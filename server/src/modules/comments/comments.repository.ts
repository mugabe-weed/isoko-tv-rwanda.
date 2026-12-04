import type { RowDataPacket } from 'mysql2/promise';
import { dbExecute, dbQuery, isDatabaseReady, withTransaction } from '../../config/database.ts';
import { previewStore } from '../../services/previewStore.ts';
import type { CommentRecord } from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';

interface CommentRow extends RowDataPacket {
  id: string;
  video_id: string | null;
  video_title: string | null;
  parent_id: string | null;
  user_id: string;
  author_name: string;
  author_location: string;
  category_slug: string;
  content: string;
  status: 'approved' | 'pending' | 'flagged' | 'rejected';
  likes_count: number;
  reports_count: number;
  created_at: Date | string;
}

interface LikeRow extends RowDataPacket {
  comment_id: string;
}

function mapRow(row: CommentRow, viewerLikedIds: Set<string>): CommentRecord {
  return {
    id: row.id,
    videoId: row.video_id ?? undefined,
    videoTitle: row.video_title ?? undefined,
    parentId: row.parent_id,
    userId: row.user_id,
    authorName: row.author_name,
    authorLocation: row.author_location,
    categorySlug: row.category_slug,
    content: row.content,
    createdAt: new Date(row.created_at).toISOString(),
    likesCount: Number(row.likes_count),
    reportsCount: Number(row.reports_count),
    status: row.status,
    viewerHasLiked: viewerLikedIds.has(row.id),
  };
}

interface CountRow extends RowDataPacket {
  total: number;
}

export const commentsRepository = {
  async list(options: {
    videoId?: string;
    categorySlug?: string;
    includeAll?: boolean;
    viewerUserId?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: CommentRecord[]; total: number; page: number; limit: number }> {
    const page = Math.max(1, Math.floor(Number(options.page ?? 1) || 1));
    const limit = Math.min(Math.max(1, Math.floor(Number(options.limit ?? 100) || 100)), 200);
    const offset = (page - 1) * limit;

    if (isDatabaseReady()) {
      const clauses: string[] = [];
      const params: unknown[] = [];

      if (!options.includeAll) {
        clauses.push("c.status = 'approved'");
      }
      if (options.videoId) {
        clauses.push('c.video_id = ?');
        params.push(options.videoId);
      }
      if (options.categorySlug && options.categorySlug !== 'all') {
        clauses.push('c.category_slug = ?');
        params.push(options.categorySlug);
      }

      const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

      const countRows = await dbQuery<CountRow[]>(
        `SELECT COUNT(*) AS total FROM comments c ${whereSql}`,
        params
      );
      const total = Number(countRows[0]?.total ?? 0);

      const rows = await dbQuery<CommentRow[]>(
        `SELECT c.*, COALESCE(v.editorial_title, v.youtube_title) AS video_title
         FROM comments c
         LEFT JOIN videos v ON v.youtube_id = c.video_id OR v.id = c.video_id
         ${whereSql}
         ORDER BY c.created_at DESC
         LIMIT ${limit} OFFSET ${offset}`,
        params
      );
      const likedIds = new Set<string>();
      if (options.viewerUserId) {
        const likes = await dbQuery<LikeRow[]>(
          'SELECT comment_id FROM comment_reactions WHERE user_id = ?',
          [options.viewerUserId]
        );
        for (const l of likes) likedIds.add(l.comment_id);
      }
      return {
        items: rows.map((r) => mapRow(r, likedIds)),
        total,
        page,
        limit,
      };
    }

    let list = previewStore.comments.map((c) => {
      const vid = c.videoId
        ? previewStore.videos.find((v) => v.youtubeId === c.videoId || v.id === c.videoId)
        : undefined;
      return {
        ...c,
        videoTitle: c.videoTitle || vid?.title,
        viewerHasLiked: options.viewerUserId
          ? previewStore.commentLikes.has(`${c.id}:${options.viewerUserId}`)
          : false,
      };
    });

    if (!options.includeAll) {
      list = list.filter((c) => c.status === 'approved');
    }
    if (options.videoId) {
      list = list.filter((c) => c.videoId === options.videoId);
    }
    if (options.categorySlug && options.categorySlug !== 'all') {
      list = list.filter((c) => c.categorySlug === options.categorySlug);
    }
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return {
      items: list.slice(offset, offset + limit),
      total: list.length,
      page,
      limit,
    };
  },

  async findById(id: string): Promise<CommentRecord | null> {
    if (isDatabaseReady()) {
      const rows = await dbQuery<CommentRow[]>(
        'SELECT * FROM comments WHERE id = ? LIMIT 1',
        [id]
      );
      return rows[0] ? mapRow(rows[0], new Set()) : null;
    }
    return previewStore.comments.find((c) => c.id === id) ?? null;
  },

  async create(input: {
    userId: string;
    authorName: string;
    authorLocation: string;
    categorySlug: string;
    content: string;
    videoId?: string;
    parentId?: string;
  }): Promise<CommentRecord> {
    const id = generateId('cmt');
    const createdAt = new Date().toISOString();

    if (isDatabaseReady()) {
      await dbExecute(
        `INSERT INTO comments
          (id, video_id, parent_id, user_id, author_name, author_location, category_slug, content, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'approved')`,
        [
          id,
          input.videoId ?? null,
          input.parentId ?? null,
          input.userId,
          input.authorName,
          input.authorLocation || 'Rwanda',
          input.categorySlug,
          input.content,
        ]
      );
      const created = await this.findById(id);
      if (!created) throw new Error('Failed to load created comment');
      return created;
    }

    const vid = input.videoId
      ? previewStore.videos.find((v) => v.youtubeId === input.videoId || v.id === input.videoId)
      : undefined;

    const record: CommentRecord = {
      id,
      videoId: input.videoId,
      videoTitle: vid?.title,
      parentId: input.parentId ?? null,
      userId: input.userId,
      authorName: input.authorName,
      authorLocation: input.authorLocation || 'Rwanda',
      categorySlug: input.categorySlug,
      content: input.content,
      createdAt,
      likesCount: 0,
      reportsCount: 0,
      status: 'approved',
      viewerHasLiked: false,
    };
    previewStore.comments.unshift(record);
    return record;
  },

  async toggleLike(
    commentId: string,
    userId: string
  ): Promise<{ likesCount: number; liked: boolean } | null> {
    const existing = await this.findById(commentId);
    if (!existing) return null;

    if (isDatabaseReady()) {
      return withTransaction(async (conn) => {
        const [rows] = await conn.execute<RowDataPacket[]>(
          'SELECT id FROM comment_reactions WHERE comment_id = ? AND user_id = ? LIMIT 1',
          [commentId, userId]
        );
        let liked = false;
        if (rows[0]) {
          await conn.execute('DELETE FROM comment_reactions WHERE id = ?', [rows[0].id]);
          await conn.execute(
            'UPDATE comments SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = ?',
            [commentId]
          );
          liked = false;
        } else {
          await conn.execute(
            'INSERT INTO comment_reactions (id, comment_id, user_id, reaction_type) VALUES (?, ?, ?, "like")',
            [generateId('cr'), commentId, userId]
          );
          await conn.execute('UPDATE comments SET likes_count = likes_count + 1 WHERE id = ?', [
            commentId,
          ]);
          liked = true;
        }
        const [updatedRows] = await conn.execute<CommentRow[]>(
          'SELECT likes_count FROM comments WHERE id = ? LIMIT 1',
          [commentId]
        );
        return {
          likesCount: Number(updatedRows[0]?.likes_count ?? 0),
          liked,
        };
      });
    }

    const key = `${commentId}:${userId}`;
    let liked = false;
    if (previewStore.commentLikes.has(key)) {
      previewStore.commentLikes.delete(key);
      existing.likesCount = Math.max(0, existing.likesCount - 1);
    } else {
      previewStore.commentLikes.add(key);
      existing.likesCount += 1;
      liked = true;
    }
    return { likesCount: existing.likesCount, liked };
  },

  async report(
    commentId: string,
    reporterUserId: string,
    reason: string
  ): Promise<{ reported: boolean; reportsCount: number; status: CommentRecord['status'] } | null> {
    const existing = await this.findById(commentId);
    if (!existing) return null;

    if (isDatabaseReady()) {
      return withTransaction(async (conn) => {
        const [prev] = await conn.execute<RowDataPacket[]>(
          'SELECT id FROM comment_reports WHERE comment_id = ? AND reporter_user_id = ? LIMIT 1',
          [commentId, reporterUserId]
        );
        if (!prev[0]) {
          await conn.execute(
            'INSERT INTO comment_reports (id, comment_id, reporter_user_id, reason) VALUES (?, ?, ?, ?)',
            [generateId('rep'), commentId, reporterUserId, reason]
          );
          await conn.execute(
            `UPDATE comments
             SET reports_count = reports_count + 1,
                 status = CASE WHEN reports_count + 1 >= 3 THEN 'flagged' ELSE status END
             WHERE id = ?`,
            [commentId]
          );
        }
        const [rows] = await conn.execute<CommentRow[]>(
          'SELECT reports_count, status FROM comments WHERE id = ? LIMIT 1',
          [commentId]
        );
        return {
          reported: true,
          reportsCount: Number(rows[0]?.reports_count ?? 1),
          status: rows[0]?.status ?? 'flagged',
        };
      });
    }

    const key = `${commentId}:${reporterUserId}`;
    if (!previewStore.commentReports.has(key)) {
      previewStore.commentReports.add(key);
      existing.reportsCount += 1;
      if (existing.reportsCount >= 3 && existing.status === 'approved') {
        existing.status = 'flagged';
      }
    }
    return {
      reported: true,
      reportsCount: existing.reportsCount,
      status: existing.status,
    };
  },

  async updateStatus(
    commentId: string,
    status: CommentRecord['status']
  ): Promise<CommentRecord | null> {
    if (isDatabaseReady()) {
      const res = await dbExecute('UPDATE comments SET status = ? WHERE id = ?', [
        status,
        commentId,
      ]);
      if (res.affectedRows === 0) return null;
      return this.findById(commentId);
    }

    const existing = previewStore.comments.find((c) => c.id === commentId);
    if (!existing) return null;
    existing.status = status;
    return existing;
  },

  async remove(commentId: string): Promise<boolean> {
    if (isDatabaseReady()) {
      const res = await dbExecute('DELETE FROM comments WHERE id = ? OR parent_id = ?', [
        commentId,
        commentId,
      ]);
      return res.affectedRows > 0;
    }

    const before = previewStore.comments.length;
    previewStore.comments = previewStore.comments.filter(
      (c) => c.id !== commentId && c.parentId !== commentId
    );
    return previewStore.comments.length < before;
  },
};
