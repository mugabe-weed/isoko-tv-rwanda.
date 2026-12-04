import 'dotenv/config';
import type { RowDataPacket } from 'mysql2/promise';
import {
  closeDatabasePool,
  dbQuery,
  isDatabaseReady,
  testDatabaseConnection,
  withTransaction,
} from '../config/database.ts';
import { INITIAL_CATEGORIES, INITIAL_SERIES, INITIAL_VIDEOS } from '../data/officialCatalog.ts';

function toMysqlDatetime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString().slice(0, 19).replace('T', ' ');
  }
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

export async function seedOfficialCatalog(): Promise<{
  categoriesSeeded: number;
  videosSeeded: number;
  seriesSeeded: number;
}> {
  if (!isDatabaseReady()) {
    const status = await testDatabaseConnection();
    if (!status.configured || !status.connected) {
      throw new Error(
        status.error || 'MySQL environment variables are not configured. Set MYSQL_* before seeding.'
      );
    }
  }

  await withTransaction(async (conn) => {
    for (const cat of INITIAL_CATEGORIES) {
      await conn.execute(
        `INSERT INTO categories
          (id, slug, name_en, name_rw, name_fr, description_en, description_rw, description_fr, accent_tone, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name_en = VALUES(name_en),
           name_rw = VALUES(name_rw),
           name_fr = VALUES(name_fr)`,
        [
          cat.id,
          cat.slug,
          cat.name.en,
          cat.name.rw,
          cat.name.fr,
          cat.description.en,
          cat.description.rw,
          cat.description.fr,
          cat.accentTone,
          cat.sortOrder,
        ]
      );
    }

    for (const video of INITIAL_VIDEOS) {
      await conn.execute(
        `INSERT INTO videos
          (id, youtube_id, youtube_title, youtube_description, published_at, duration, thumbnail_url,
           primary_category_slug, secondary_category_slug, playlist_id, playlist_title,
           is_featured, is_trending, is_published, verified_official, stats_source)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unavailable')
         ON DUPLICATE KEY UPDATE
           youtube_title = VALUES(youtube_title),
           thumbnail_url = VALUES(thumbnail_url),
           verified_official = 1`,
        [
          video.id,
          video.youtubeId,
          video.youtubeTitle,
          video.youtubeDescription,
          toMysqlDatetime(video.publishedAt),
          video.duration,
          video.thumbnailUrl,
          video.categorySlug,
          video.secondaryCategorySlug ?? null,
          video.playlistId ?? null,
          video.playlistTitle ?? null,
          video.isFeatured ? 1 : 0,
          video.isTrending ? 1 : 0,
          video.isPublished ? 1 : 0,
          video.verifiedOfficial ? 1 : 0,
        ]
      );

      const catRow = INITIAL_CATEGORIES.find((c) => c.slug === video.categorySlug);
      if (catRow) {
        await conn.execute(
          `INSERT IGNORE INTO video_categories (video_id, category_id, is_primary) VALUES (?, ?, 1)`,
          [video.id, catRow.id]
        );
      }
      if (video.secondaryCategorySlug) {
        const secRow = INITIAL_CATEGORIES.find((c) => c.slug === video.secondaryCategorySlug);
        if (secRow) {
          await conn.execute(
            `INSERT IGNORE INTO video_categories (video_id, category_id, is_primary) VALUES (?, ?, 0)`,
            [video.id, secRow.id]
          );
        }
      }
    }

    for (const ser of INITIAL_SERIES) {
      await conn.execute(
        `INSERT IGNORE INTO playlists (id, youtube_playlist_id, title, description, thumbnail_url, item_count)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          ser.youtubePlaylistId,
          ser.youtubePlaylistId,
          ser.title,
          ser.description.en,
          ser.thumbnailUrl,
          ser.episodes.length,
        ]
      );

      await conn.execute(
        `INSERT INTO series
          (id, slug, youtube_playlist_id, title, description_en, description_rw, description_fr,
           thumbnail_url, category_slug, is_official_playlist, is_featured, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           title = VALUES(title),
           thumbnail_url = VALUES(thumbnail_url)`,
        [
          ser.id,
          ser.slug,
          ser.youtubePlaylistId,
          ser.title,
          ser.description.en,
          ser.description.rw,
          ser.description.fr,
          ser.thumbnailUrl,
          ser.categorySlug,
          ser.isOfficialPlaylist ? 1 : 0,
          ser.isFeatured ? 1 : 0,
          ser.isPublished ? 1 : 0,
        ]
      );

      for (const ep of ser.episodes) {
        await conn.execute(
          `INSERT IGNORE INTO episodes (id, series_id, video_id, episode_number)
           VALUES (?, ?, ?, ?)`,
          [`ep-${ser.id}-${ep.videoId}`, ser.id, ep.videoId, ep.episodeNumber]
        );
      }
    }
  });

  return {
    categoriesSeeded: INITIAL_CATEGORIES.length,
    videosSeeded: INITIAL_VIDEOS.length,
    seriesSeeded: INITIAL_SERIES.length,
  };
}

export async function seedOfficialCatalogIfEmpty(): Promise<{
  seeded: boolean;
  categoriesSeeded: number;
  videosSeeded: number;
  seriesSeeded: number;
}> {
  const rows = await dbQuery<Array<RowDataPacket & { total: number }>>(
    'SELECT COUNT(*) AS total FROM videos'
  );
  const videoCount = Number(rows[0]?.total ?? 0);
  if (videoCount > 0) {
    return {
      seeded: false,
      categoriesSeeded: 0,
      videosSeeded: 0,
      seriesSeeded: 0,
    };
  }
  const result = await seedOfficialCatalog();
  return { seeded: true, ...result };
}

export async function seedCorporateCatalogIfEmpty(): Promise<{ seeded: boolean }> {
  if (!isDatabaseReady()) {
    const status = await testDatabaseConnection();
    if (!status.configured || !status.connected) {
      throw new Error(
        status.error || 'MySQL environment variables are not configured. Set MYSQL_* before seeding.'
      );
    }
  }

  const {
    INITIAL_CASTING_OPPORTUNITIES,
    INITIAL_CLIENTS_PARTNERS,
    INITIAL_COMPANY_PROFILE,
    INITIAL_NEWS_ARTICLES,
    INITIAL_PORTFOLIO_PROJECTS,
    INITIAL_SERVICES,
    INITIAL_TALENT_PROFILES,
    INITIAL_TEAM_MEMBERS,
  } = await import('../data/corporateCatalog.ts');

  const countRows = await dbQuery<Array<RowDataPacket & { total: number }>>(
    'SELECT COUNT(*) AS total FROM services'
  );
  if (Number(countRows[0]?.total ?? 0) > 0) {
    return { seeded: false };
  }

  await withTransaction(async (conn) => {
    for (const sec of INITIAL_COMPANY_PROFILE) {
      await conn.execute(
        `INSERT IGNORE INTO company_profile_sections
          (id, section_key, title, subtitle, content, metadata_json, sort_order, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          sec.id,
          sec.sectionKey,
          sec.title,
          sec.subtitle ?? null,
          sec.content,
          sec.metadata ? JSON.stringify(sec.metadata) : null,
          sec.sortOrder,
          sec.isPublished ? 1 : 0,
        ]
      );
    }
    for (const srv of INITIAL_SERVICES) {
      await conn.execute(
        `INSERT IGNORE INTO services
          (id, slug, title, subtitle, summary, description, deliverables_json, category_label, hero_image_url, icon_name, sort_order, is_featured, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          srv.id,
          srv.slug,
          srv.title,
          srv.subtitle,
          srv.summary,
          srv.description,
          JSON.stringify(srv.deliverables),
          srv.categoryLabel,
          srv.heroImageUrl,
          srv.iconName,
          srv.sortOrder,
          srv.isFeatured ? 1 : 0,
          srv.isPublished ? 1 : 0,
        ]
      );
    }
    for (const proj of INITIAL_PORTFOLIO_PROJECTS) {
      await conn.execute(
        `INSERT IGNORE INTO portfolio_projects
          (id, slug, title, category_slug, client_name, summary, description, credits_json, video_url, youtube_id, cover_image_url, gallery_json, production_date, location, is_placeholder, is_featured, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          proj.id,
          proj.slug,
          proj.title,
          proj.categorySlug,
          proj.clientName ?? null,
          proj.summary,
          proj.description,
          JSON.stringify(proj.credits),
          proj.videoUrl ?? null,
          proj.youtubeId ?? null,
          proj.coverImageUrl,
          JSON.stringify(proj.gallery),
          proj.productionDate ?? null,
          proj.location,
          proj.isPlaceholder ? 1 : 0,
          proj.isFeatured ? 1 : 0,
          proj.isPublished ? 1 : 0,
        ]
      );
    }
    for (const art of INITIAL_NEWS_ARTICLES) {
      await conn.execute(
        `INSERT IGNORE INTO news_articles
          (id, slug, title, excerpt, content, category, tags_json, article_type, cover_image_url, gallery_json, author_name, author_role, is_placeholder, is_featured, status, published_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          art.id,
          art.slug,
          art.title,
          art.excerpt,
          art.content,
          art.category,
          JSON.stringify(art.tags),
          art.articleType,
          art.coverImageUrl,
          JSON.stringify(art.gallery),
          art.authorName,
          art.authorRole,
          art.isPlaceholder ? 1 : 0,
          art.isFeatured ? 1 : 0,
          art.status,
          toMysqlDatetime(art.publishedAt),
        ]
      );
    }
    for (const opp of INITIAL_CASTING_OPPORTUNITIES) {
      await conn.execute(
        `INSERT IGNORE INTO casting_opportunities
          (id, slug, title, role_type, category, location, deadline, description, requirements_json, compensation_info, is_placeholder, is_featured, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          opp.id,
          opp.slug,
          opp.title,
          opp.roleType,
          opp.category,
          opp.location,
          opp.deadline ?? null,
          opp.description,
          JSON.stringify(opp.requirements),
          opp.compensationInfo ?? null,
          opp.isPlaceholder ? 1 : 0,
          opp.isFeatured ? 1 : 0,
          opp.status,
        ]
      );
    }
    for (const tal of INITIAL_TALENT_PROFILES) {
      await conn.execute(
        `INSERT IGNORE INTO talent_profiles
          (id, full_name, email, phone, location, specialty, bio, skills_json, avatar_url, status, is_public_showcase, is_placeholder)
         VALUES (?, ?, '', '', ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tal.id,
          tal.fullName,
          tal.location,
          tal.specialty,
          tal.bio,
          JSON.stringify(tal.skills),
          tal.avatarUrl ?? null,
          tal.status,
          tal.isPublicShowcase ? 1 : 0,
          tal.isPlaceholder ? 1 : 0,
        ]
      );
    }
    for (const mem of INITIAL_TEAM_MEMBERS) {
      await conn.execute(
        `INSERT IGNORE INTO team_members
          (id, name, role_title, department, bio, photo_url, sort_order, is_placeholder, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          mem.id,
          mem.name,
          mem.roleTitle,
          mem.department,
          mem.bio,
          mem.photoUrl ?? null,
          mem.sortOrder,
          mem.isPlaceholder ? 1 : 0,
          mem.isPublished ? 1 : 0,
        ]
      );
    }
    for (const cp of INITIAL_CLIENTS_PARTNERS) {
      await conn.execute(
        `INSERT IGNORE INTO clients_partners
          (id, name, sector, website_url, logo_url, description, sort_order, is_placeholder, is_published)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          cp.id,
          cp.name,
          cp.sector,
          cp.websiteUrl ?? null,
          cp.logoUrl ?? null,
          cp.description,
          cp.sortOrder,
          cp.isPlaceholder ? 1 : 0,
          cp.isPublished ? 1 : 0,
        ]
      );
    }
  });

  return { seeded: true };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedOfficialCatalog()
    .then(async (res) => {
      const corp = await seedCorporateCatalogIfEmpty();
      console.log('Seed complete:', { ...res, corporate: corp });
      return closeDatabasePool();
    })
    .catch((err) => {
      console.error('Seed failed:', err instanceof Error ? err.message : err);
      process.exitCode = 1;
    });
}
