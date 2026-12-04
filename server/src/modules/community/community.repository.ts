import type { RowDataPacket } from 'mysql2/promise';
import { dbExecute, dbQuery, isDatabaseReady, withTransaction } from '../../config/database.ts';
import { previewStore } from '../../services/previewStore.ts';
import type { CommunityPostRecord } from '../../types/index.ts';
import { generateId } from '../../utils/crypto.ts';

interface CommunityPostRow extends RowDataPacket {
  id: string;
  user_id: string;
  author_name: string;
  author_location: string;
  category_slug: string;
  title: string;
  content: string;
  likes_count: number;
  status: 'approved' | 'pending' | 'flagged' | 'rejected';
  created_at: Date | string;
}

interface CountRow extends RowDataPacket {
  total: number;
}

interface PostLikeRow extends RowDataPacket {
  post_id: string;
}

function mapRow(row: CommunityPostRow, viewerLikedIds: Set<string>): CommunityPostRecord {
  return {
    id: row.id,
    userId: row.user_id,
    authorName: row.author_name,
    authorLocation: row.author_location,
    categorySlug: row.category_slug,
    title: row.title,
    content: row.content,
    likesCount: Number(row.likes_count),
    viewerHasLiked: viewerLikedIds.has(row.id),
    status: row.status,
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export const communityRepository = {
  async listPosts(options: {
    categorySlug?: string;
    status?: CommunityPostRecord['status'];
    includeAll?: boolean;
    viewerUserId?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: CommunityPostRecord[]; total: number; page: number; limit: number }> {
    const page = Math.max(1, Math.floor(Number(options.page ?? 1) || 1));
    const limit = Math.min(Math.max(1, Math.floor(Number(options.limit ?? 20) || 20)), 100);
    const offset = (page - 1) * limit;

    if (isDatabaseReady()) {
      const clauses: string[] = [];
      const params: unknown[] = [];

      if (options.includeAll) {
        if (options.status) {
          clauses.push('status = ?');
          params.push(options.status);
        }
      } else {
        clauses.push("status = 'approved'");
      }

      if (options.categorySlug && options.categorySlug !== 'all') {
        clauses.push('category_slug = ?');
        params.push(options.categorySlug);
      }

      const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const countRows = await dbQuery<CountRow[]>(
        `SELECT COUNT(*) AS total FROM community_posts ${whereSql}`,
        params
      );
      const total = Number(countRows[0]?.total ?? 0);

      const rows = await dbQuery<CommunityPostRow[]>(
        `SELECT * FROM community_posts ${whereSql} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
        params
      );

      const likedIds = new Set<string>();
      if (options.viewerUserId) {
        const likes = await dbQuery<PostLikeRow[]>(
          'SELECT post_id FROM community_reactions WHERE user_id = ?',
          [options.viewerUserId]
        );
        for (const l of likes) likedIds.add(l.post_id);
      }

      return {
        items: rows.map((r) => mapRow(r, likedIds)),
        total,
        page,
        limit,
      };
    }

    let list = previewStore.communityPosts.map((p) => ({
      ...p,
      viewerHasLiked: options.viewerUserId
        ? previewStore.communityPostLikes.has(`${p.id}:${options.viewerUserId}`)
        : false,
    }));

    if (options.includeAll) {
      if (options.status) {
        list = list.filter((p) => p.status === options.status);
      }
    } else {
      list = list.filter((p) => p.status === 'approved');
    }

    if (options.categorySlug && options.categorySlug !== 'all') {
      list = list.filter((p) => p.categorySlug === options.categorySlug);
    }

    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return {
      items: list.slice(offset, offset + limit),
      total: list.length,
      page,
      limit,
    };
  },

  async findById(id: string): Promise<CommunityPostRecord | null> {
    if (isDatabaseReady()) {
      const rows = await dbQuery<CommunityPostRow[]>(
        'SELECT * FROM community_posts WHERE id = ? LIMIT 1',
        [id]
      );
      return rows[0] ? mapRow(rows[0], new Set()) : null;
    }
    return previewStore.communityPosts.find((p) => p.id === id) ?? null;
  },

  async create(input: {
    userId: string;
    authorName: string;
    authorLocation: string;
    categorySlug: string;
    title: string;
    content: string;
  }): Promise<CommunityPostRecord> {
    const id = generateId('post');
    const createdAt = new Date().toISOString();

    if (isDatabaseReady()) {
      await dbExecute(
        `INSERT INTO community_posts
          (id, user_id, author_name, author_location, category_slug, title, content, likes_count, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'approved')`,
        [
          id,
          input.userId,
          input.authorName,
          input.authorLocation || 'Rwanda',
          input.categorySlug,
          input.title,
          input.content,
        ]
      );
      const created = await this.findById(id);
      if (!created) throw new Error('Failed to load created community post');
      return created;
    }

    const record: CommunityPostRecord = {
      id,
      userId: input.userId,
      authorName: input.authorName,
      authorLocation: input.authorLocation || 'Rwanda',
      categorySlug: input.categorySlug,
      title: input.title,
      content: input.content,
      likesCount: 0,
      viewerHasLiked: false,
      status: 'approved',
      createdAt,
    };
    previewStore.communityPosts.unshift(record);
    return record;
  },

  async toggleLike(
    postId: string,
    userId: string
  ): Promise<{ likesCount: number; liked: boolean } | null> {
    const existing = await this.findById(postId);
    if (!existing) return null;

    if (isDatabaseReady()) {
      return withTransaction(async (conn) => {
        const [rows] = await conn.execute<RowDataPacket[]>(
          'SELECT id FROM community_reactions WHERE post_id = ? AND user_id = ? LIMIT 1',
          [postId, userId]
        );
        let liked = false;
        if (rows[0]) {
          await conn.execute('DELETE FROM community_reactions WHERE id = ?', [rows[0].id]);
          await conn.execute(
            'UPDATE community_posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = ?',
            [postId]
          );
          liked = false;
        } else {
          await conn.execute(
            'INSERT INTO community_reactions (id, post_id, user_id, reaction_type) VALUES (?, ?, ?, "like")',
            [generateId('cpr'), postId, userId]
          );
          await conn.execute(
            'UPDATE community_posts SET likes_count = likes_count + 1 WHERE id = ?',
            [postId]
          );
          liked = true;
        }

        const [updatedRows] = await conn.execute<CommunityPostRow[]>(
          'SELECT likes_count FROM community_posts WHERE id = ? LIMIT 1',
          [postId]
        );
        return {
          likesCount: Number(updatedRows[0]?.likes_count ?? 0),
          liked,
        };
      });
    }

    const key = `${postId}:${userId}`;
    let liked = false;
    if (previewStore.communityPostLikes.has(key)) {
      previewStore.communityPostLikes.delete(key);
      existing.likesCount = Math.max(0, existing.likesCount - 1);
    } else {
      previewStore.communityPostLikes.add(key);
      existing.likesCount += 1;
      liked = true;
    }
    return { likesCount: existing.likesCount, liked };
  },

  async updateStatus(
    postId: string,
    status: CommunityPostRecord['status']
  ): Promise<CommunityPostRecord | null> {
    if (isDatabaseReady()) {
      const res = await dbExecute('UPDATE community_posts SET status = ? WHERE id = ?', [
        status,
        postId,
      ]);
      if (res.affectedRows === 0) return null;
      return this.findById(postId);
    }

    const existing = previewStore.communityPosts.find((p) => p.id === postId);
    if (!existing) return null;
    existing.status = status;
    return existing;
  },

  async remove(postId: string): Promise<boolean> {
    if (isDatabaseReady()) {
      const res = await dbExecute('DELETE FROM community_posts WHERE id = ?', [postId]);
      return res.affectedRows > 0;
    }

    const before = previewStore.communityPosts.length;
    previewStore.communityPosts = previewStore.communityPosts.filter((p) => p.id !== postId);
    return previewStore.communityPosts.length < before;
  },
};
