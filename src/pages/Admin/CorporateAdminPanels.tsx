import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Edit3,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { MediaFrame } from '../../components/ui/MediaFrame';
import { useContentStore } from '../../contexts/ContentStoreContext';
import { CORPORATE_MEDIA, PORTFOLIO_CATEGORY_META, SPECIALTY_LABELS } from '../../data/corporateDefaults';
import { apiRequest, getAccessToken } from '../../services/apiClient';
import type {
  ApplicationStatus,
  CastingApplication,
  CastingOpportunity,
  CastingRoleType,
  ClientPartner,
  CompanyProfileSection,
  CorporateService,
  MediaAsset,
  NewsArticle,
  PortfolioCategorySlug,
  PortfolioProject,
  TalentProfile,
  TeamMember,
} from '../../types';

interface PanelProps {
  isAdmin: boolean;
  isModerator: boolean;
  notifySuccess: (msg: string) => void;
  notifyError: (err: unknown) => void;
}

const INPUT_CLS =
  'min-h-[40px] px-3 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]';

const TEXTAREA_CLS =
  'w-full px-3 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]';

function useUploadedMediaAssets(): MediaAsset[] {
  const [assets, setAssets] = useState<MediaAsset[]>([]);

  useEffect(() => {
    let active = true;
    apiRequest<MediaAsset[]>('/api/media')
      .then((res) => {
        if (active) setAssets(res.data);
      })
      .catch(() => {
        if (active) setAssets([]);
      });
    return () => {
      active = false;
    };
  }, []);

  return assets;
}

function MediaLibraryQuickSelect({
  assets,
  value,
  onSelect,
  label,
}: {
  assets: MediaAsset[];
  value: string;
  onSelect: (url: string) => void;
  label: string;
}) {
  const studioPresets: { label: string; url: string }[] = [
    { label: 'Studio Preset — Cinema Set', url: CORPORATE_MEDIA.heroCinema },
    { label: 'Studio Preset — Film & Documentary', url: CORPORATE_MEDIA.filmDocumentary },
    { label: 'Studio Preset — Photography Studio', url: CORPORATE_MEDIA.photographyStudio },
    { label: 'Studio Preset — Motion & Branding', url: CORPORATE_MEDIA.motionBranding },
    { label: 'Studio Preset — Directing & Cameras (BTS)', url: CORPORATE_MEDIA.btsDirectorSet },
    { label: 'Studio Preset — Kigali Broadcast Horizon', url: CORPORATE_MEDIA.kigaliBackdrop },
    { label: 'Studio Preset — Studio Control Suite', url: CORPORATE_MEDIA.studioControl },
  ];

  const allUrls = new Set([...assets.map((a) => a.urlPath), ...studioPresets.map((p) => p.url)]);
  const selectVal = allUrls.has(value) ? value : '';

  return (
    <select
      value={selectVal}
      onChange={(e) => {
        if (e.target.value) onSelect(e.target.value);
      }}
      aria-label={label}
      className={INPUT_CLS}
    >
      <option value="">Choose from Media Library / Studio Presets...</option>
      {assets.length > 0 && (
        <optgroup label="Uploaded Media Library">
          {assets.map((a) => (
            <option key={a.id} value={a.urlPath}>
              {a.title} ({a.category})
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label="Studio Curated Imagery">
        {studioPresets.map((preset) => (
          <option key={preset.url} value={preset.url}>
            {preset.label}
          </option>
        ))}
      </optgroup>
    </select>
  );
}

async function downloadProtectedFile(storedName: string) {
  const token = getAccessToken();
  const res = await fetch(`/api/casting/files/${encodeURIComponent(storedName)}`, {
    credentials: 'include',
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!res.ok) {
    throw new Error(`Unable to download document (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = storedName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* -------------------------------------------------------------------------- */
/* 1. Company Profile, SEO Settings, Team & Partners                          */
/* -------------------------------------------------------------------------- */

export function AdminCompanyTeamPanel({
  isAdmin,
  notifySuccess,
  notifyError,
}: PanelProps) {
  const {
    companyProfile,
    teamMembers,
    clientsPartners,
    publicSettings,
    updateSiteSettings,
    refreshCorporateCatalog,
  } = useContentStore();
  const mediaAssets = useUploadedMediaAssets();

  const [subTab, setSubTab] = useState<'profile' | 'seo' | 'team' | 'partners'>('profile');

  // Company profile section editor
  const [selectedKey, setSelectedKey] = useState<string>(companyProfile[0]?.sectionKey || 'mission');
  const activeSection: CompanyProfileSection | undefined = companyProfile.find(
    (s) => s.sectionKey === selectedKey
  );
  const [secTitle, setSecTitle] = useState('');
  const [secSubtitle, setSecSubtitle] = useState('');
  const [secContent, setSecContent] = useState('');
  const [secPublished, setSecPublished] = useState(true);

  useEffect(() => {
    if (!activeSection && companyProfile.length > 0) {
      setSelectedKey(companyProfile[0].sectionKey);
      return;
    }
    if (activeSection) {
      setSecTitle(activeSection.title);
      setSecSubtitle(activeSection.subtitle || '');
      setSecContent(activeSection.content);
      setSecPublished(activeSection.isPublished);
    }
  }, [activeSection, companyProfile]);

  // Homepage / SEO & Studio Contact settings
  const normalizedPhone =
    publicSettings.contact_phone &&
    !/780\s*000\s*000|788\s*000\s*000|\(Placeholder\)/i.test(publicSettings.contact_phone)
      ? publicSettings.contact_phone
      : '+250 788 366 317';

  const [corpSettings, setCorpSettings] = useState({
    tagline: publicSettings.tagline || 'Stories. Creativity. Impact.',
    hero_headline: publicSettings.hero_headline || 'WE CREATE STORIES THAT MATTER.',
    hero_subtitle: publicSettings.hero_subtitle || '',
    contact_phone: normalizedPhone,
    contact_email: publicSettings.contact_email || '',
    office_address: publicSettings.office_address || 'Kigali, Rwanda',
    seo_default_title: publicSettings.seo_default_title || 'ISOKO TV RWANDA LTD',
    seo_default_description: publicSettings.seo_default_description || '',
  });

  useEffect(() => {
    const nextPhone =
      publicSettings.contact_phone &&
      !/780\s*000\s*000|788\s*000\s*000|\(Placeholder\)/i.test(publicSettings.contact_phone)
        ? publicSettings.contact_phone
        : '+250 788 366 317';
    setCorpSettings({
      tagline: publicSettings.tagline || 'Stories. Creativity. Impact.',
      hero_headline: publicSettings.hero_headline || 'WE CREATE STORIES THAT MATTER.',
      hero_subtitle: publicSettings.hero_subtitle || '',
      contact_phone: nextPhone,
      contact_email: publicSettings.contact_email || '',
      office_address: publicSettings.office_address || 'Kigali, Rwanda',
      seo_default_title: publicSettings.seo_default_title || 'ISOKO TV RWANDA LTD',
      seo_default_description: publicSettings.seo_default_description || '',
    });
  }, [publicSettings]);

  // Team member form
  const [allTeam, setAllTeam] = useState<TeamMember[]>(teamMembers);
  const [tName, setTName] = useState('');
  const [tRole, setTRole] = useState('');
  const [tDept, setTDept] = useState('Production');
  const [tBio, setTBio] = useState('');
  const [tPhoto, setTPhoto] = useState(CORPORATE_MEDIA.btsDirectorSet);
  const [tPlaceholder, setTPlaceholder] = useState(false);

  // Partner form
  const [allPartners, setAllPartners] = useState<ClientPartner[]>(clientsPartners);
  const [pName, setPName] = useState('');
  const [pSector, setPSector] = useState('Media & Institutions');
  const [pDesc, setPDesc] = useState('');
  const [pWebsite, setPWebsite] = useState('');
  const [pPlaceholder, setPPlaceholder] = useState(false);

  const loadAllTeamAndPartners = useCallback(async () => {
    try {
      const [tr, pr] = await Promise.all([
        apiRequest<TeamMember[]>('/api/company/team?includeAll=true'),
        apiRequest<ClientPartner[]>('/api/company/partners?includeAll=true'),
      ]);
      setAllTeam(tr.data);
      setAllPartners(pr.data);
    } catch {
      setAllTeam(teamMembers);
      setAllPartners(clientsPartners);
    }
  }, [teamMembers, clientsPartners]);

  useEffect(() => {
    void loadAllTeamAndPartners();
  }, [loadAllTeamAndPartners]);

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/company/profile/${encodeURIComponent(selectedKey)}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: secTitle.trim(),
          subtitle: secSubtitle.trim() || null,
          content: secContent.trim(),
          isPublished: secPublished,
        }),
      });
      await refreshCorporateCatalog();
      notifySuccess(`Company profile section "${selectedKey}" saved.`);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleSaveCorpSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateSiteSettings(corpSettings);
      await refreshCorporateCatalog();
      notifySuccess('Homepage hero & SEO settings updated.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/company/team', {
        method: 'POST',
        body: JSON.stringify({
          name: tName.trim(),
          roleTitle: tRole.trim(),
          department: tDept.trim(),
          bio: tBio.trim(),
          photoUrl: tPhoto.trim() || null,
          isPlaceholder: tPlaceholder,
          isPublished: true,
        }),
      });
      setTName('');
      setTRole('');
      setTBio('');
      await Promise.all([refreshCorporateCatalog(), loadAllTeamAndPartners()]);
      notifySuccess('Team member added.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleDeleteTeam = async (id: string) => {
    try {
      await apiRequest(`/api/company/team/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await Promise.all([refreshCorporateCatalog(), loadAllTeamAndPartners()]);
      notifySuccess('Team member deleted.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleCreatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/company/partners', {
        method: 'POST',
        body: JSON.stringify({
          name: pName.trim(),
          sector: pSector.trim(),
          description: pDesc.trim(),
          websiteUrl: pWebsite.trim() || null,
          isPlaceholder: pPlaceholder,
          isPublished: true,
        }),
      });
      setPName('');
      setPDesc('');
      setPWebsite('');
      await Promise.all([refreshCorporateCatalog(), loadAllTeamAndPartners()]);
      notifySuccess('Client / Partner entry created.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleDeletePartner = async (id: string) => {
    try {
      await apiRequest(`/api/company/partners/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await Promise.all([refreshCorporateCatalog(), loadAllTeamAndPartners()]);
      notifySuccess('Client / Partner deleted.');
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-2">
        {(
          [
            ['profile', 'Company Profile Sections'],
            ['seo', 'Homepage Hero & SEO'],
            ['team', `Team Members (${allTeam.length})`],
            ['partners', `Clients & Partners (${allPartners.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`px-3.5 py-2 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === key
                ? 'bg-[#171717] text-[#F5F3EF]'
                : 'text-[#292929] hover:bg-[#F5F3EF] hover:text-[#171717]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'profile' && (
        <form
          onSubmit={(e) => void handleSaveSection(e)}
          className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-[#171717]">
              Edit Company Profile Section
            </h2>
            <select
              value={selectedKey}
              onChange={(e) => setSelectedKey(e.target.value)}
              aria-label="Select profile section"
              className="min-h-[38px] px-3 py-1.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs text-[#171717]"
            >
              {companyProfile.map((sec) => (
                <option key={sec.id} value={sec.sectionKey}>
                  {sec.sectionKey} — {sec.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium text-[#525252] mb-1">Section Title</label>
              <input
                type="text"
                required
                value={secTitle}
                onChange={(e) => setSecTitle(e.target.value)}
                className={`w-full ${INPUT_CLS}`}
              />
            </div>
            <div>
              <label className="block font-medium text-[#525252] mb-1">Subtitle (optional)</label>
              <input
                type="text"
                value={secSubtitle}
                onChange={(e) => setSecSubtitle(e.target.value)}
                className={`w-full ${INPUT_CLS}`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#525252] mb-1">Section Content</label>
            <textarea
              rows={5}
              required
              value={secContent}
              onChange={(e) => setSecContent(e.target.value)}
              className={TEXTAREA_CLS}
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-xs text-[#292929] cursor-pointer">
              <input
                type="checkbox"
                checked={secPublished}
                onChange={(e) => setSecPublished(e.target.checked)}
                className="accent-[#B08B45]"
              />
              <span>Published on Company Profile page</span>
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Section</span>
            </button>
          </div>
        </form>
      )}

      {subTab === 'seo' && (
        <form
          onSubmit={(e) => void handleSaveCorpSettings(e)}
          className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 space-y-4 text-xs"
        >
          <h2 className="font-display text-xl font-semibold text-[#171717]">
            Homepage Copy, Studio Contact & SEO Metadata
          </h2>
          {!isAdmin && (
            <p className="text-[#8C6A2B] font-medium">
              Note: Saving global site settings requires ADMIN or SUPER_ADMIN permissions.
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-[#525252] mb-1">Company Tagline</label>
              <input
                type="text"
                value={corpSettings.tagline}
                onChange={(e) => setCorpSettings((p) => ({ ...p, tagline: e.target.value }))}
                className={`w-full ${INPUT_CLS}`}
              />
            </div>
            <div>
              <label className="block font-medium text-[#525252] mb-1">Hero Headline</label>
              <input
                type="text"
                value={corpSettings.hero_headline}
                onChange={(e) => setCorpSettings((p) => ({ ...p, hero_headline: e.target.value }))}
                className={`w-full ${INPUT_CLS}`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-[#525252] mb-1">Hero Subtitle</label>
              <textarea
                rows={2}
                value={corpSettings.hero_subtitle}
                onChange={(e) => setCorpSettings((p) => ({ ...p, hero_subtitle: e.target.value }))}
                className={TEXTAREA_CLS}
              />
            </div>
            <div>
              <label className="block font-medium text-[#525252] mb-1">Studio Contact Phone</label>
              <input
                type="tel"
                value={corpSettings.contact_phone}
                onChange={(e) => setCorpSettings((p) => ({ ...p, contact_phone: e.target.value }))}
                placeholder="+250 788 366 317"
                className={`w-full ${INPUT_CLS} tabular-nums`}
              />
            </div>
            <div>
              <label className="block font-medium text-[#525252] mb-1">Official Company Email</label>
              <input
                type="email"
                value={corpSettings.contact_email}
                onChange={(e) => setCorpSettings((p) => ({ ...p, contact_email: e.target.value }))}
                placeholder="Enter official email when ready"
                className={`w-full ${INPUT_CLS}`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-[#525252] mb-1">Office Address</label>
              <input
                type="text"
                value={corpSettings.office_address}
                onChange={(e) => setCorpSettings((p) => ({ ...p, office_address: e.target.value }))}
                className={`w-full ${INPUT_CLS}`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-[#525252] mb-1">SEO Default Title</label>
              <input
                type="text"
                value={corpSettings.seo_default_title}
                onChange={(e) =>
                  setCorpSettings((p) => ({ ...p, seo_default_title: e.target.value }))
                }
                className={`w-full ${INPUT_CLS}`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-medium text-[#525252] mb-1">SEO Default Description</label>
              <textarea
                rows={2}
                value={corpSettings.seo_default_description}
                onChange={(e) =>
                  setCorpSettings((p) => ({ ...p, seo_default_description: e.target.value }))
                }
                className={TEXTAREA_CLS}
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={!isAdmin}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] disabled:opacity-40 text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Corporate Settings</span>
          </button>
        </form>
      )}

      {subTab === 'team' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleCreateTeam(e)}
            className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 space-y-4"
          >
            <h2 className="font-display text-xl font-semibold text-[#171717] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#B08B45]" />
              <span>Add Team Member</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                type="text"
                required
                value={tName}
                onChange={(e) => setTName(e.target.value)}
                placeholder="Full Name"
                className={INPUT_CLS}
              />
              <input
                type="text"
                required
                value={tRole}
                onChange={(e) => setTRole(e.target.value)}
                placeholder="Role Title (e.g., Head of Cinematography)"
                className={INPUT_CLS}
              />
              <input
                type="text"
                required
                value={tDept}
                onChange={(e) => setTDept(e.target.value)}
                placeholder="Department"
                className={INPUT_CLS}
              />
              <MediaLibraryQuickSelect
                assets={mediaAssets}
                value={tPhoto}
                onSelect={setTPhoto}
                label="Choose portrait from media library"
              />
              <input
                type="text"
                value={tPhoto}
                onChange={(e) => setTPhoto(e.target.value)}
                placeholder="Photo URL (/api/media/files/... or /src/assets/images/...)"
                className={`sm:col-span-2 ${INPUT_CLS}`}
              />
            </div>
            <textarea
              rows={2}
              required
              value={tBio}
              onChange={(e) => setTBio(e.target.value)}
              placeholder="Short biography..."
              className={TEXTAREA_CLS}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-[#292929] cursor-pointer">
                <input
                  type="checkbox"
                  checked={tPlaceholder}
                  onChange={(e) => setTPlaceholder(e.target.checked)}
                  className="accent-[#B08B45]"
                />
                <span>Mark as Sample Role Slot</span>
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
              >
                Add Member
              </button>
            </div>
          </form>

          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
            {allTeam.map((m) => (
              <div key={m.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#171717]">
                    {m.name} · <span className="text-[#8C6A2B]">{m.roleTitle}</span>
                  </p>
                  <p className="text-xs text-[#525252]">
                    {m.department} {m.isPlaceholder ? '· Placeholder Slot' : ''}
                  </p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteTeam(m.id)}
                    aria-label={`Delete ${m.name}`}
                    className="p-2 text-[#525252] hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'partners' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleCreatePartner(e)}
            className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 space-y-4"
          >
            <h2 className="font-display text-xl font-semibold text-[#171717] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#B08B45]" />
              <span>Add Client / Partner</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={pName}
                onChange={(e) => setPName(e.target.value)}
                placeholder="Organization Name"
                className={INPUT_CLS}
              />
              <input
                type="text"
                required
                value={pSector}
                onChange={(e) => setPSector(e.target.value)}
                placeholder="Sector"
                className={INPUT_CLS}
              />
              <input
                type="url"
                value={pWebsite}
                onChange={(e) => setPWebsite(e.target.value)}
                placeholder="Website URL (optional)"
                className={INPUT_CLS}
              />
            </div>
            <textarea
              rows={2}
              required
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              placeholder="Collaboration description..."
              className={TEXTAREA_CLS}
            />
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs text-[#292929] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pPlaceholder}
                  onChange={(e) => setPPlaceholder(e.target.checked)}
                  className="accent-[#B08B45]"
                />
                <span>Mark as Sample Placeholder</span>
              </label>
              <button
                type="submit"
                className="px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
              >
                Add Partner
              </button>
            </div>
          </form>

          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
            {allPartners.map((p) => (
              <div key={p.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#171717]">{p.name}</p>
                  <p className="text-xs text-[#525252]">
                    {p.sector} {p.isPlaceholder ? '· Placeholder Slot' : ''}
                  </p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => void handleDeletePartner(p.id)}
                    aria-label={`Delete ${p.name}`}
                    className="p-2 text-[#525252] hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Services Manager                                                        */
/* -------------------------------------------------------------------------- */

export function AdminServicesPanel({ isAdmin, notifySuccess, notifyError }: PanelProps) {
  const { services, refreshCorporateCatalog } = useContentStore();
  const mediaAssets = useUploadedMediaAssets();
  const [items, setItems] = useState<CorporateService[]>(services);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [categoryLabel, setCategoryLabel] = useState('Production Division');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [heroImageUrl, setHeroImageUrl] = useState(CORPORATE_MEDIA.heroCinema);

  const loadServices = useCallback(async () => {
    try {
      const res = await apiRequest<CorporateService[]>('/api/services?includeAll=true');
      setItems(res.data);
    } catch {
      setItems(services);
    }
  }, [services]);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  const startEdit = (srv: CorporateService) => {
    setEditingId(srv.id);
    setSlug(srv.slug);
    setTitle(srv.title);
    setSubtitle(srv.subtitle);
    setCategoryLabel(srv.categoryLabel);
    setSummary(srv.summary);
    setDescription(srv.description);
    setDeliverablesText(srv.deliverables.join(', '));
    setHeroImageUrl(srv.heroImageUrl);
  };

  const resetForm = () => {
    setEditingId(null);
    setSlug('');
    setTitle('');
    setSubtitle('');
    setSummary('');
    setDescription('');
    setDeliverablesText('');
    setHeroImageUrl(CORPORATE_MEDIA.heroCinema);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const deliverables = deliverablesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (deliverables.length === 0) {
      notifyError(new Error('Please list at least one deliverable separated by commas.'));
      return;
    }

    const payload = {
      slug:
        slug.trim() ||
        title
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
      title: title.trim(),
      subtitle: subtitle.trim(),
      categoryLabel: categoryLabel.trim(),
      summary: summary.trim(),
      description: description.trim(),
      deliverables,
      heroImageUrl: heroImageUrl.trim(),
      isPublished: true,
    };

    try {
      if (editingId) {
        await apiRequest(`/api/services/${encodeURIComponent(editingId)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notifySuccess('Service updated.');
      } else {
        await apiRequest('/api/services', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notifySuccess('New service added.');
      }
      resetForm();
      await Promise.all([refreshCorporateCatalog(), loadServices()]);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/services/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await Promise.all([refreshCorporateCatalog(), loadServices()]);
      notifySuccess('Service removed.');
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => void handleSave(e)}
        className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#171717]">
            {editingId ? 'Edit Service' : 'Create Corporate Service'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-[#525252] hover:text-[#171717] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Service Title"
            className={INPUT_CLS}
          />
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="url-slug (auto if empty)"
            className={INPUT_CLS}
          />
          <input
            type="text"
            required
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="Subtitle"
            className={INPUT_CLS}
          />
          <input
            type="text"
            required
            value={categoryLabel}
            onChange={(e) => setCategoryLabel(e.target.value)}
            placeholder="Division Label"
            className={INPUT_CLS}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={heroImageUrl}
            onChange={(e) => setHeroImageUrl(e.target.value)}
            placeholder="Hero image URL"
            className={INPUT_CLS}
          />
          <MediaLibraryQuickSelect
            assets={mediaAssets}
            value={heroImageUrl}
            onSelect={setHeroImageUrl}
            label="Pick service hero image from media library"
          />
        </div>
        <input
          type="text"
          required
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Short 1-2 sentence summary..."
          className={`w-full ${INPUT_CLS}`}
        />
        <textarea
          rows={3}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Full service description..."
          className={TEXTAREA_CLS}
        />
        <input
          type="text"
          required
          value={deliverablesText}
          onChange={(e) => setDeliverablesText(e.target.value)}
          placeholder="Deliverables (comma-separated, e.g., Commercial Spots, Brand Films, Post-Production)"
          className={`w-full ${INPUT_CLS}`}
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{editingId ? 'Save Service Changes' : 'Create Service'}</span>
        </button>
      </form>

      <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
        {items.map((srv) => (
          <div key={srv.id} className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#171717]">{srv.title}</p>
              <p className="text-xs text-[#525252]">
                /services/{srv.slug} · {srv.deliverables.length} deliverables
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => startEdit(srv)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-[#F5F3EF] hover:bg-[#EAE6DF] border border-[#171717]/15 text-xs text-[#171717] cursor-pointer"
              >
                <Edit3 className="w-3 h-3 text-[#8C6A2B]" />
                <span>Edit</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => void handleDelete(srv.id)}
                  aria-label={`Delete ${srv.title}`}
                  className="p-1.5 text-[#525252] hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Portfolio Manager                                                       */
/* -------------------------------------------------------------------------- */

export function AdminPortfolioPanel({ isAdmin, notifySuccess, notifyError }: PanelProps) {
  const { portfolioProjects, refreshCorporateCatalog } = useContentStore();
  const mediaAssets = useUploadedMediaAssets();
  const [items, setItems] = useState<PortfolioProject[]>(portfolioProjects);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [categorySlug, setCategorySlug] = useState<PortfolioCategorySlug>('corporate-videos');
  const [clientName, setClientName] = useState('');
  const [location, setLocation] = useState('Kigali, Rwanda');
  const [youtubeId, setYoutubeId] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState(CORPORATE_MEDIA.heroCinema);
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [isFeatured, setIsFeatured] = useState(true);
  const [isPlaceholder, setIsPlaceholder] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const res = await apiRequest<PortfolioProject[]>(
        '/api/portfolio?includeUnpublished=true&limit=100'
      );
      setItems(res.data);
    } catch {
      setItems(portfolioProjects);
    }
  }, [portfolioProjects]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const startEdit = (p: PortfolioProject) => {
    setEditingId(p.id);
    setTitle(p.title);
    setSlug(p.slug);
    setCategorySlug(p.categorySlug);
    setClientName(p.clientName || '');
    setLocation(p.location);
    setYoutubeId(p.youtubeId || '');
    setCoverImageUrl(p.coverImageUrl);
    setSummary(p.summary);
    setDescription(p.description);
    setIsFeatured(p.isFeatured);
    setIsPlaceholder(p.isPlaceholder);
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setClientName('');
    setYoutubeId('');
    setSummary('');
    setDescription('');
    setCoverImageUrl(CORPORATE_MEDIA.heroCinema);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      slug:
        slug.trim() ||
        title
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
      title: title.trim(),
      categorySlug,
      clientName: clientName.trim() || null,
      location: location.trim() || 'Kigali, Rwanda',
      youtubeId: youtubeId.trim() || null,
      coverImageUrl: coverImageUrl.trim(),
      summary: summary.trim(),
      description: description.trim(),
      isFeatured,
      isPlaceholder,
      isPublished: true,
    };

    try {
      if (editingId) {
        await apiRequest(`/api/portfolio/${encodeURIComponent(editingId)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notifySuccess('Portfolio project updated.');
      } else {
        await apiRequest('/api/portfolio', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notifySuccess('Portfolio project published.');
      }
      resetForm();
      await Promise.all([refreshCorporateCatalog(), loadAll()]);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleTogglePublished = async (p: PortfolioProject) => {
    try {
      await apiRequest(`/api/portfolio/${encodeURIComponent(p.id)}`, {
        method: 'PUT',
        body: JSON.stringify({ isPublished: !p.isPublished }),
      });
      await Promise.all([refreshCorporateCatalog(), loadAll()]);
      notifySuccess('Publication status updated.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/portfolio/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await Promise.all([refreshCorporateCatalog(), loadAll()]);
      notifySuccess('Portfolio project deleted.');
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => void handleSave(e)}
        className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#171717]">
            {editingId ? 'Edit Production Project' : 'Add Production Project'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-[#525252] hover:text-[#171717] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Project Title"
            className={INPUT_CLS}
          />
          <select
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value as PortfolioCategorySlug)}
            className={INPUT_CLS}
          >
            {PORTFOLIO_CATEGORY_META.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="url-slug (auto if empty)"
            className={INPUT_CLS}
          />
          <input
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="Client / Production Unit (optional)"
            className={INPUT_CLS}
          />
          <input
            type="text"
            value={youtubeId}
            onChange={(e) => setYoutubeId(e.target.value)}
            placeholder="YouTube Video ID (11 chars, optional)"
            className={INPUT_CLS}
          />
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g., Kigali, Rwanda)"
            className={INPUT_CLS}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={coverImageUrl}
            onChange={(e) => setCoverImageUrl(e.target.value)}
            placeholder="Cover Image URL (/api/media/files/... or /src/assets/images/...)"
            className={INPUT_CLS}
          />
          <MediaLibraryQuickSelect
            assets={mediaAssets}
            value={coverImageUrl}
            onSelect={setCoverImageUrl}
            label="Pick portfolio cover image from media library"
          />
        </div>
        <input
          type="text"
          required
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Concise project summary..."
          className={`w-full ${INPUT_CLS}`}
        />
        <textarea
          rows={3}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Detailed production narrative & scope..."
          className={TEXTAREA_CLS}
        />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs text-[#292929]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-[#B08B45]"
              />
              <span>Featured on Homepage</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPlaceholder}
                onChange={(e) => setIsPlaceholder(e.target.checked)}
                className="accent-[#B08B45]"
              />
              <span>Sample Showcase Slot</span>
            </label>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{editingId ? 'Save Project' : 'Publish Project'}</span>
          </button>
        </div>
      </form>

      <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
        {items.map((proj) => (
          <div key={proj.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#171717] truncate">{proj.title}</p>
              <p className="text-xs text-[#525252]">
                {proj.categorySlug} · {proj.location}
                {proj.isPlaceholder ? ' · Sample Slot' : ''}
                {!proj.isPublished ? ' · Draft' : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleTogglePublished(proj)}
                className={`px-2.5 py-1 rounded-sm text-xs font-medium cursor-pointer ${
                  proj.isPublished
                    ? 'bg-emerald-50 border border-emerald-700/25 text-emerald-800'
                    : 'bg-[#F5F3EF] border border-[#171717]/15 text-[#525252]'
                }`}
              >
                {proj.isPublished ? 'Published' : 'Draft'}
              </button>
              <button
                type="button"
                onClick={() => startEdit(proj)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-[#F5F3EF] hover:bg-[#EAE6DF] border border-[#171717]/15 text-xs text-[#171717] cursor-pointer"
              >
                <Edit3 className="w-3 h-3 text-[#8C6A2B]" />
                <span>Edit</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => void handleDelete(proj.id)}
                  aria-label={`Delete ${proj.title}`}
                  className="p-1.5 text-[#525252] hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Newsroom & Behind the Scenes Manager                                    */
/* -------------------------------------------------------------------------- */

export function AdminNewsroomPanel({ isAdmin, notifySuccess, notifyError }: PanelProps) {
  const { newsArticles, refreshCorporateCatalog } = useContentStore();
  const mediaAssets = useUploadedMediaAssets();
  const [items, setItems] = useState<NewsArticle[]>(newsArticles);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('Studio News');
  const [articleType, setArticleType] = useState<'news' | 'behind_the_scenes'>('news');
  const [authorName, setAuthorName] = useState('ISOKO TV Editorial Desk');
  const [coverImageUrl, setCoverImageUrl] = useState(CORPORATE_MEDIA.btsDirectorSet);
  const [tagsText, setTagsText] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<'published' | 'draft'>('published');

  const loadAll = useCallback(async () => {
    try {
      const res = await apiRequest<NewsArticle[]>('/api/newsroom?includeDrafts=true&limit=100');
      setItems(res.data);
    } catch {
      setItems(newsArticles);
    }
  }, [newsArticles]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const startEdit = (a: NewsArticle) => {
    setEditingId(a.id);
    setTitle(a.title);
    setSlug(a.slug);
    setCategory(a.category);
    setArticleType(a.articleType);
    setAuthorName(a.authorName);
    setCoverImageUrl(a.coverImageUrl);
    setTagsText(a.tags.join(', '));
    setExcerpt(a.excerpt);
    setContent(a.content);
    setStatus(a.status);
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setTagsText('');
    setExcerpt('');
    setContent('');
    setStatus('published');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const tags = tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      slug:
        slug.trim() ||
        title
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
      title: title.trim(),
      category: category.trim(),
      articleType,
      authorName: authorName.trim(),
      coverImageUrl: coverImageUrl.trim(),
      tags,
      excerpt: excerpt.trim(),
      content: content.trim(),
      status,
    };

    try {
      if (editingId) {
        await apiRequest(`/api/newsroom/${encodeURIComponent(editingId)}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notifySuccess('Article updated.');
      } else {
        await apiRequest('/api/newsroom', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notifySuccess('Article created.');
      }
      resetForm();
      await Promise.all([refreshCorporateCatalog(), loadAll()]);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/newsroom/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await Promise.all([refreshCorporateCatalog(), loadAll()]);
      notifySuccess('Article deleted.');
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => void handleSave(e)}
        className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#171717]">
            {editingId ? 'Edit Story / BTS Dispatch' : 'Publish Newsroom or Behind-the-Scenes Story'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-[#525252] hover:text-[#171717] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Headline"
            className={INPUT_CLS}
          />
          <select
            value={articleType}
            onChange={(e) => setArticleType(e.target.value as 'news' | 'behind_the_scenes')}
            className={INPUT_CLS}
          >
            <option value="news">Newsroom Article</option>
            <option value="behind_the_scenes">Behind the Scenes Story</option>
          </select>
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="url-slug (auto if empty)"
            className={INPUT_CLS}
          />
          <input
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category (e.g., Production Updates)"
            className={INPUT_CLS}
          />
          <input
            type="text"
            required
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="Author Name"
            className={INPUT_CLS}
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
            className={INPUT_CLS}
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={coverImageUrl}
            onChange={(e) => setCoverImageUrl(e.target.value)}
            placeholder="Cover Image URL"
            className={INPUT_CLS}
          />
          <MediaLibraryQuickSelect
            assets={mediaAssets}
            value={coverImageUrl}
            onSelect={setCoverImageUrl}
            label="Pick newsroom cover image from media library"
          />
        </div>

        <input
          type="text"
          value={tagsText}
          onChange={(e) => setTagsText(e.target.value)}
          placeholder="Tags (comma-separated)"
          className={`w-full ${INPUT_CLS}`}
        />

        <input
          type="text"
          required
          value={excerpt}
          onChange={(e) => setExcerpt(e.target.value)}
          placeholder="Short excerpt..."
          className={`w-full ${INPUT_CLS}`}
        />
        <textarea
          rows={4}
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Full editorial story..."
          className={TEXTAREA_CLS}
        />

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{editingId ? 'Save Article' : 'Save Story'}</span>
        </button>
      </form>

      <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
        {items.map((art) => (
          <div key={art.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#171717] truncate">{art.title}</p>
              <p className="text-xs text-[#525252]">
                {art.articleType === 'behind_the_scenes' ? 'Behind the Scenes' : 'News'} ·{' '}
                {art.category} · <span className="uppercase text-[#8C6A2B] font-semibold">{art.status}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startEdit(art)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-[#F5F3EF] hover:bg-[#EAE6DF] border border-[#171717]/15 text-xs text-[#171717] cursor-pointer"
              >
                <Edit3 className="w-3 h-3 text-[#8C6A2B]" />
                <span>Edit</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => void handleDelete(art.id)}
                  aria-label={`Delete ${art.title}`}
                  className="p-1.5 text-[#525252] hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Casting Opportunities, Talents & Applications Hub                       */
/* -------------------------------------------------------------------------- */

export function AdminCastingPanel({
  isAdmin,
  isModerator,
  notifySuccess,
  notifyError,
}: PanelProps) {
  const { castingOpportunities, refreshCorporateCatalog } = useContentStore();
  const [subTab, setSubTab] = useState<'opportunities' | 'talents' | 'applications'>(
    'opportunities'
  );

  const [opportunities, setOpportunities] = useState<CastingOpportunity[]>(castingOpportunities);
  const [talents, setTalents] = useState<TalentProfile[]>([]);
  const [applications, setApplications] = useState<CastingApplication[]>([]);

  // Opportunity form
  const [oppTitle, setOppTitle] = useState('');
  const [oppSlug, setOppSlug] = useState('');
  const [oppRole, setOppRole] = useState<CastingRoleType>('actor');
  const [oppCat, setOppCat] = useState('Television Production');
  const [oppLoc, setOppLoc] = useState('Kigali, Rwanda');
  const [oppDesc, setOppDesc] = useState('');
  const [oppReqs, setOppReqs] = useState('');

  // Notes map for applications
  const [notesByApp, setNotesByApp] = useState<Record<string, string>>({});

  const loadAll = useCallback(async () => {
    const [oppsRes, talRes, appRes] = await Promise.allSettled([
      apiRequest<CastingOpportunity[]>('/api/casting/opportunities?includeDrafts=true'),
      apiRequest<TalentProfile[]>('/api/casting/admin/talents'),
      apiRequest<CastingApplication[]>('/api/casting/admin/applications'),
    ]);
    if (oppsRes.status === 'fulfilled') setOpportunities(oppsRes.value.data);
    if (talRes.status === 'fulfilled') setTalents(talRes.value.data);
    if (appRes.status === 'fulfilled') setApplications(appRes.value.data);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateOpp = async (e: React.FormEvent) => {
    e.preventDefault();
    const requirements = oppReqs
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (requirements.length === 0) {
      notifyError(new Error('Enter at least one requirement separated by commas.'));
      return;
    }
    try {
      await apiRequest('/api/casting/opportunities', {
        method: 'POST',
        body: JSON.stringify({
          slug:
            oppSlug.trim() ||
            oppTitle
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/(^-|-$)/g, ''),
          title: oppTitle.trim(),
          roleType: oppRole,
          category: oppCat.trim(),
          location: oppLoc.trim(),
          description: oppDesc.trim(),
          requirements,
          status: 'open',
        }),
      });
      setOppTitle('');
      setOppSlug('');
      setOppDesc('');
      setOppReqs('');
      await Promise.all([refreshCorporateCatalog(), loadAll()]);
      notifySuccess('Casting opportunity created.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleUpdateOppStatus = async (opp: CastingOpportunity, status: 'open' | 'closed' | 'draft') => {
    try {
      await apiRequest(`/api/casting/opportunities/${encodeURIComponent(opp.id)}`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      await Promise.all([refreshCorporateCatalog(), loadAll()]);
      notifySuccess('Casting status updated.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleDeleteOpp = async (id: string) => {
    try {
      await apiRequest(`/api/casting/opportunities/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await Promise.all([refreshCorporateCatalog(), loadAll()]);
      notifySuccess('Casting opportunity deleted.');
    } catch (err) {
      notifyError(err);
    }
  };

  const handleTalentUpdate = async (
    t: TalentProfile,
    patch: { status?: 'pending' | 'approved' | 'archived'; isPublicShowcase?: boolean }
  ) => {
    try {
      await apiRequest(`/api/casting/talents/${encodeURIComponent(t.id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await Promise.all([refreshCorporateCatalog(), loadAll()]);
      notifySuccess(`Updated talent profile for ${t.fullName}.`);
    } catch (err) {
      notifyError(err);
    }
  };

  const handleAppStatus = async (app: CastingApplication, status: ApplicationStatus) => {
    try {
      await apiRequest(`/api/casting/applications/${encodeURIComponent(app.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          reviewerNotes: notesByApp[app.id] ?? app.reviewerNotes ?? null,
        }),
      });
      await loadAll();
      notifySuccess(`Application ${app.trackingCode} updated to ${status}.`);
    } catch (err) {
      notifyError(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-2">
        {(
          [
            ['opportunities', `Casting Calls (${opportunities.length})`],
            ['talents', `Registered Talent (${talents.length})`],
            ['applications', `Applications (${applications.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`px-3.5 py-2 rounded-sm text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === key
                ? 'bg-[#171717] text-[#F5F3EF]'
                : 'text-[#292929] hover:bg-[#F5F3EF] hover:text-[#171717]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'opportunities' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => void handleCreateOpp(e)}
            className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 space-y-4"
          >
            <h2 className="font-display text-xl font-semibold text-[#171717] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#B08B45]" />
              <span>Create Casting Opportunity</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                type="text"
                required
                value={oppTitle}
                onChange={(e) => setOppTitle(e.target.value)}
                placeholder="Role / Call Title"
                className={INPUT_CLS}
              />
              <select
                value={oppRole}
                onChange={(e) => setOppRole(e.target.value as CastingRoleType)}
                className={INPUT_CLS}
              >
                {(['actor', 'model', 'photographer', 'filmmaker', 'voice_talent', 'crew'] as const).map(
                  (r) => (
                    <option key={r} value={r}>
                      {SPECIALTY_LABELS[r] || r}
                    </option>
                  )
                )}
              </select>
              <input
                type="text"
                required
                value={oppCat}
                onChange={(e) => setOppCat(e.target.value)}
                placeholder="Category"
                className={INPUT_CLS}
              />
              <input
                type="text"
                required
                value={oppLoc}
                onChange={(e) => setOppLoc(e.target.value)}
                placeholder="Location"
                className={INPUT_CLS}
              />
            </div>
            <input
              type="text"
              required
              value={oppReqs}
              onChange={(e) => setOppReqs(e.target.value)}
              placeholder="Requirements (comma-separated)"
              className={`w-full ${INPUT_CLS}`}
            />
            <textarea
              rows={3}
              required
              value={oppDesc}
              onChange={(e) => setOppDesc(e.target.value)}
              placeholder="Role brief and expectations..."
              className={TEXTAREA_CLS}
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
            >
              Publish Casting Call
            </button>
          </form>

          <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
            {opportunities.map((opp) => (
              <div key={opp.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#171717]">{opp.title}</p>
                  <p className="text-xs text-[#525252]">
                    {SPECIALTY_LABELS[opp.roleType] || opp.roleType} · {opp.location}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {(['open', 'closed', 'draft'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => void handleUpdateOppStatus(opp, st)}
                      className={`px-2.5 py-1 rounded-sm text-xs capitalize cursor-pointer ${
                        opp.status === st
                          ? 'bg-[#B08B45] text-[#FFFFFF] font-semibold'
                          : 'bg-[#F5F3EF] text-[#292929] hover:bg-[#EAE6DF]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteOpp(opp.id)}
                      aria-label={`Delete ${opp.title}`}
                      className="p-1.5 text-[#525252] hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'talents' && (
        <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
          {talents.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#525252]">No talent profiles found.</div>
          ) : (
            talents.map((t) => (
              <div key={t.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#171717]">
                      {t.fullName} ·{' '}
                      <span className="text-[#8C6A2B]">
                        {SPECIALTY_LABELS[t.specialty] || t.specialty}
                      </span>
                    </p>
                    <p className="text-xs text-[#525252]">
                      {t.email || 'private'} · {t.phone || 'private'} · {t.location}
                    </p>
                  </div>
                  <span className="font-mono text-xs uppercase text-[#8C6A2B] font-semibold">
                    {t.status}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#292929]">{t.bio}</p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {isModerator &&
                    (['pending', 'approved', 'archived'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => void handleTalentUpdate(t, { status: st })}
                        className={`px-2.5 py-1 rounded-sm text-xs capitalize cursor-pointer ${
                          t.status === st
                            ? 'bg-[#171717] text-[#F5F3EF] font-semibold'
                            : 'bg-[#F5F3EF] text-[#292929] hover:bg-[#EAE6DF]'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  {isModerator && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleTalentUpdate(t, { isPublicShowcase: !t.isPublicShowcase })
                      }
                      className={`px-2.5 py-1 rounded-sm text-xs font-medium cursor-pointer ${
                        t.isPublicShowcase
                          ? 'bg-emerald-50 border border-emerald-700/25 text-emerald-800'
                          : 'bg-[#F5F3EF] border border-[#171717]/15 text-[#525252]'
                      }`}
                    >
                      {t.isPublicShowcase ? 'Public Showcase: ON' : 'Public Showcase: OFF'}
                    </button>
                  )}
                  {t.cvFilePath && (
                    <button
                      type="button"
                      onClick={() =>
                        void downloadProtectedFile(t.cvFilePath!).catch(notifyError)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-[#F5F3EF] border border-[#171717]/15 text-xs font-medium text-[#171717] cursor-pointer"
                    >
                      <Download className="w-3 h-3 text-[#8C6A2B]" />
                      <span>Download CV</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'applications' && (
        <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm divide-y divide-[#171717]/10">
          {applications.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#525252]">
              No casting applications submitted yet.
            </div>
          ) : (
            applications.map((app) => (
              <div key={app.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#171717]">
                      {app.applicantName}{' '}
                      <span className="font-mono text-xs text-[#8C6A2B] ml-1">
                        ({app.trackingCode})
                      </span>
                    </p>
                    <p className="text-xs text-[#525252]">
                      {app.opportunityTitle || app.opportunityId} · {app.email} · {app.phone}
                    </p>
                  </div>
                  <span className="font-mono text-xs uppercase text-[#8C6A2B] font-semibold">
                    {app.status}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#292929]">{app.coverNote}</p>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={notesByApp[app.id] ?? app.reviewerNotes ?? ''}
                    onChange={(e) =>
                      setNotesByApp((prev) => ({ ...prev, [app.id]: e.target.value }))
                    }
                    placeholder="Internal reviewer notes..."
                    className="flex-1 min-w-[200px] min-h-[34px] px-3 py-1 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs text-[#171717] placeholder-[#737373]"
                  />
                  {app.cvFilePath && (
                    <button
                      type="button"
                      onClick={() =>
                        void downloadProtectedFile(app.cvFilePath!).catch(notifyError)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/15 text-xs font-medium text-[#171717] cursor-pointer"
                    >
                      <Download className="w-3 h-3 text-[#8C6A2B]" />
                      <span>CV</span>
                    </button>
                  )}
                </div>

                {isModerator && (
                  <div className="flex flex-wrap items-center gap-2">
                    {(['submitted', 'shortlisted', 'audition', 'selected', 'rejected'] as const).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => void handleAppStatus(app, st)}
                          className={`px-2.5 py-1 rounded-sm text-xs capitalize cursor-pointer ${
                            app.status === st
                              ? 'bg-[#171717] text-[#F5F3EF] font-semibold'
                              : 'bg-[#F5F3EF] text-[#292929] hover:bg-[#EAE6DF]'
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Media Library Manager                                                   */
/* -------------------------------------------------------------------------- */

export function AdminMediaPanel({ isAdmin, notifySuccess, notifyError }: PanelProps) {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('portfolio');
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadAssets = useCallback(async () => {
    try {
      const res = await apiRequest<MediaAsset[]>('/api/media');
      setAssets(res.data);
    } catch {
      setAssets([]);
    }
  }, []);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      notifyError(new Error('Please choose a JPEG, PNG, or WEBP image (max 5 MB).'));
      return;
    }
    const fd = new FormData();
    fd.append('file', file);
    if (title.trim()) fd.append('title', title.trim());
    fd.append('category', category);

    setUploading(true);
    try {
      await apiRequest('/api/media/upload', { method: 'POST', body: fd });
      setFile(null);
      setTitle('');
      await loadAssets();
      notifySuccess('Media image uploaded.');
    } catch (err) {
      notifyError(err);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/media/${encodeURIComponent(id)}`, { method: 'DELETE' });
      await loadAssets();
      notifySuccess('Media asset deleted.');
    } catch (err) {
      notifyError(err);
    }
  };

  const copyUrl = async (asset: MediaAsset) => {
    try {
      await navigator.clipboard.writeText(asset.urlPath);
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      notifySuccess(`Asset URL: ${asset.urlPath}`);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => void handleUpload(e)}
        className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-5 space-y-4"
      >
        <h2 className="font-display text-xl font-semibold text-[#171717] flex items-center gap-2">
          <Upload className="w-4 h-4 text-[#B08B45]" />
          <span>Upload Corporate Media Image</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Asset Title (optional)"
            className={INPUT_CLS}
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={INPUT_CLS}
          >
            <option value="portfolio">Portfolio</option>
            <option value="newsroom">Newsroom</option>
            <option value="services">Services</option>
            <option value="team">Team / Partners</option>
          </select>
          <label className="flex items-center gap-2 min-h-[40px] px-3 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-xs text-[#292929] cursor-pointer hover:border-[#B08B45]">
            <Upload className="w-4 h-4 text-[#8C6A2B] shrink-0" />
            <span className="truncate">{file ? file.name : 'Choose JPEG / PNG / WEBP...'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="sr-only"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={uploading}
          className="px-4 py-2 rounded-sm bg-[#171717] hover:bg-[#292929] disabled:opacity-50 text-xs font-semibold text-[#F5F3EF] cursor-pointer whitespace-nowrap"
        >
          {uploading ? 'Uploading...' : 'Upload Image'}
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {assets.length === 0 ? (
          <div className="sm:col-span-2 md:col-span-3 bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-8 text-center text-sm text-[#525252]">
            No uploaded media library images yet. Uploaded assets automatically appear in Services, Portfolio, Team, and Newsroom quick-pick selectors.
          </div>
        ) : (
          assets.map((asset) => (
            <div
              key={asset.id}
              className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm overflow-hidden flex flex-col justify-between"
            >
              <div className="aspect-video bg-[#EAE6DF]">
                <MediaFrame
                  src={asset.urlPath}
                  alt={asset.altText || asset.title}
                  tone="light"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-3.5 space-y-2 text-xs">
                <p className="font-semibold text-[#171717] truncate">{asset.title}</p>
                <p className="font-mono text-[11px] text-[#525252] truncate">{asset.urlPath}</p>
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => void copyUrl(asset)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-[#F5F3EF] hover:bg-[#EAE6DF] border border-[#171717]/15 text-[#171717] cursor-pointer"
                  >
                    {copiedId === asset.id ? (
                      <Check className="w-3 h-3 text-emerald-700" />
                    ) : (
                      <Copy className="w-3 h-3 text-[#8C6A2B]" />
                    )}
                    <span>{copiedId === asset.id ? 'Copied' : 'Copy URL'}</span>
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(asset.id)}
                      aria-label={`Delete ${asset.title}`}
                      className="p-1.5 text-[#525252] hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
