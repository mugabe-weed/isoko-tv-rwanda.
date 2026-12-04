import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  FileUp,
  Paperclip,
  Send,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useContentStore } from '../../contexts/ContentStoreContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { interpolate } from '../../i18n';
import { apiRequest } from '../../services/apiClient';
import { trackAnalyticsEvent } from '../../services/analyticsService';
import type { CorporateService, Language } from '../../types';
import { getStudioContactInfo } from '../../utils/contactInfo';
import { formatDateTime } from '../../utils/formatters';
import { getLocalizedService } from '../../utils/localizedData';
import { DirectContactLinks } from '../ui/DirectContactLinks';

interface ServiceHireFormProps {
  serviceSlug: string;
  serviceTitle: string;
  servicesList?: CorporateService[];
  allowServiceSwitch?: boolean;
  onServiceChange?: (nextSlug: string) => void;
}

interface SubmissionSuccess {
  id: string;
  referenceCode: string;
  serviceSlug: string;
  serviceTitle: string;
  projectTitle: string;
  status: string;
  emailDeliveryStatus: 'sent' | 'not_configured' | 'failed';
  customerEmailStatus: 'sent' | 'not_configured' | 'failed';
  attachmentCount: number;
  createdAt: string;
}

const INPUT_CLS =
  'w-full min-h-[44px] px-3.5 py-2.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45] focus:bg-[#FFFFFF] transition-colors';

const TEXTAREA_CLS =
  'w-full px-3.5 py-2.5 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45] focus:bg-[#FFFFFF] transition-colors';

const LABEL_CLS = 'block text-xs font-semibold text-[#292929] mb-1.5';

const VIDEO_TYPES = [
  'Corporate Video',
  'Commercial / Advertisement',
  'Event Coverage',
  'Institutional Campaign',
  'Promotional Video',
  'Music Video',
  'Social Media Video',
  'Other',
];

const PHOTOGRAPHY_TYPES = [
  'Corporate Portraits',
  'Event Photography',
  'Documentary Photography',
  'Product Photography',
  'Editorial / Lifestyle',
  'Institutional Coverage',
  'Other',
];

const FILM_PRODUCTION_TYPES = [
  'Short Documentary',
  'Feature Documentary',
  'Narrative Short Film',
  'Institutional Impact Film',
  'Cultural / Heritage Film',
  'Docu-series',
  'Other',
];

const FILM_SERVICE_MODULES = [
  'Concept & Scripting',
  'Pre-Production & Casting',
  'Principal Cinematography',
  'Editing & Color Grading',
  'Sound Design & Scoring',
  'Broadcast & Distribution Mastering',
];

const ANIMATION_TYPES = [
  '2D Explainer Animation',
  'Motion Graphics Package',
  'Broadcast Title Sequence',
  'Brand Bumper / Stinger',
  'Social Media Motion Kit',
  'Documentary Infographics',
  'Other',
];

const DESIGN_SERVICES = [
  'Complete Brand Identity System',
  'Logo & Visual Guidelines',
  'Campaign & Event Print Collateral',
  'Digital & Social Visual Kit',
  'Broadcast & Production Packaging',
  'Other',
];

const DIGITAL_SERVICES = [
  'Digital Campaign Strategy',
  'Social Media Content Production',
  'YouTube Channel & Video Distribution',
  'Media Relations & Communications Advisory',
  'Event Digital Amplification',
  'Other',
];

const OPTION_LABELS: Record<Language, Record<string, string>> = {
  en: {},
  rw: {
    'Corporate Video': 'Amashusho y’Ikigo',
    'Commercial / Advertisement': 'Amashusho yo Kwamamaza',
    'Event Coverage': 'Gufata Amashusho y’Ibirori',
    'Institutional Campaign': 'Ubukangurambaga bw’Inzego',
    'Promotional Video': 'Video Imenyekanisha',
    'Music Video': 'Amashusho y’Indirimbo',
    'Social Media Video': 'Video za Social Media',
    'Corporate Portraits': 'Amafoto y’Abayobozi b’Ikigo',
    'Event Photography': 'Amafoto y’Ibirori n’Inama',
    'Documentary Photography': 'Amafoto Mbarankuru',
    'Product Photography': 'Amafoto y’Ibicuruzwa',
    'Editorial / Lifestyle': 'Amafoto y’Umuco n’Ubuzima',
    'Institutional Coverage': 'Amafoto y’Ibikorwa by’Inzego',
    'Short Documentary': 'Filimi Mbarankuru Ngufi',
    'Feature Documentary': 'Filimi Mbarankuru Ndende',
    'Narrative Short Film': 'Filimi Ngufi y’Ikinamico',
    'Institutional Impact Film': 'Filimi y’Impinduka y’Ikigo',
    'Cultural / Heritage Film': 'Filimi y’Umuco n’Amateka',
    'Docu-series': 'Uruhererekane rwa Filimi Mbarankuru',
    'Concept & Scripting': 'Igitekerezo & Kwandika Script',
    'Pre-Production & Casting': 'Imyiteguro & Gutoranya Abakinnyi',
    'Principal Cinematography': 'Gufata Amashusho ya Sinema',
    'Editing & Color Grading': 'Guteranya & Kunoza Amabara',
    'Sound Design & Scoring': 'Amajwi & Umuziki wa Filimi',
    'Broadcast & Distribution Mastering': 'Gutegura Master yo Gusakaza',
    '2D Explainer Animation': 'Animation ya 2D Isobanura',
    'Motion Graphics Package': 'Ibirango bya Motion Graphics',
    'Broadcast Title Sequence': 'Imitwe ya Televiziyo',
    'Brand Bumper / Stinger': 'Ikirango Kigufi cy’Ikigo',
    'Social Media Motion Kit': 'Motion Kit ya Social Media',
    'Documentary Infographics': 'Imishushanyo y’Imibare muri Filimi',
    'Complete Brand Identity System': 'Ikirango Cyuzuye cy’Ikigo',
    'Logo & Visual Guidelines': 'Logo & Igitabo cy’Amabwiriza',
    'Campaign & Event Print Collateral': 'Ibyapa & Inyandiko z’Ibirori',
    'Digital & Social Visual Kit': 'Ibikoresho bya Social Media',
    'Broadcast & Production Packaging': 'Ibirango bya Televiziyo',
    'Digital Campaign Strategy': 'Ingamba zo Kwamamaza Kuri Interineti',
    'Social Media Content Production': 'Gukora Ibikubiye kuri Social Media',
    'YouTube Channel & Video Distribution': 'Umuyoboro wa YouTube & Gusakaza',
    'Media Relations & Communications Advisory': 'Itumanaho & Imikoranire n’Itangazamakuru',
    'Event Digital Amplification': 'Gusangiza Ibirori Kuri Interineti',
    Other: 'Ibindi',
  },
  fr: {
    'Corporate Video': 'Vidéo Institutionnelle & Entreprise',
    'Commercial / Advertisement': 'Spot Publicitaire / Commercial',
    'Event Coverage': 'Couverture d’Événement',
    'Institutional Campaign': 'Campagne Institutionnelle',
    'Promotional Video': 'Vidéo Promotionnelle',
    'Music Video': 'Clip Musical',
    'Social Media Video': 'Vidéo Réseaux Sociaux',
    'Corporate Portraits': 'Portraits Corporate',
    'Event Photography': 'Photographie Événementielle',
    'Documentary Photography': 'Photographie Documentaire',
    'Product Photography': 'Photographie Produit',
    'Editorial / Lifestyle': 'Éditorial / Lifestyle',
    'Institutional Coverage': 'Reportage Institutionnel',
    'Short Documentary': 'Court Documentaire',
    'Feature Documentary': 'Long Métrage Documentaire',
    'Narrative Short Film': 'Court Métrage de Fiction',
    'Institutional Impact Film': 'Film d’Impact Institutionnel',
    'Cultural / Heritage Film': 'Film Culturel & Patrimoine',
    'Docu-series': 'Série Documentaire',
    'Concept & Scripting': 'Concept & Scénario',
    'Pre-Production & Casting': 'Pré-Production & Casting',
    'Principal Cinematography': 'Tournage Principal',
    'Editing & Color Grading': 'Montage & Étalonnage',
    'Sound Design & Scoring': 'Design Sonore & Musique',
    'Broadcast & Distribution Mastering': 'Mastering Diffusion & Distribution',
    '2D Explainer Animation': 'Animation Explicative 2D',
    'Motion Graphics Package': 'Habillage Motion Graphics',
    'Broadcast Title Sequence': 'Générique Broadcast',
    'Brand Bumper / Stinger': 'Bumper / Virgule de Marque',
    'Social Media Motion Kit': 'Kit Motion Réseaux Sociaux',
    'Documentary Infographics': 'Infographies Documentaires',
    'Complete Brand Identity System': 'Système Complet d’Identité Visuelle',
    'Logo & Visual Guidelines': 'Logo & Charte Graphique',
    'Campaign & Event Print Collateral': 'Supports Imprimés & Événementiels',
    'Digital & Social Visual Kit': 'Kit Visuel Digital & Social',
    'Broadcast & Production Packaging': 'Habillage Broadcast & Production',
    'Digital Campaign Strategy': 'Stratégie de Campagne Digitale',
    'Social Media Content Production': 'Production de Contenus Sociaux',
    'YouTube Channel & Video Distribution': 'Chaîne YouTube & Diffusion Vidéo',
    'Media Relations & Communications Advisory': 'Relations Médias & Conseil',
    'Event Digital Amplification': 'Amplification Digitale d’Événements',
    Other: 'Autre',
  },
};

function getOptionLabel(option: string, lang: Language): string {
  return OPTION_LABELS[lang]?.[option] || option;
}

const ALLOWED_EXTS = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.webp', '.txt', '.ppt', '.pptx'];
const MAX_FILES = 3;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export function ServiceHireForm({
  serviceSlug,
  serviceTitle,
  servicesList,
  allowServiceSwitch = false,
  onServiceChange,
}: ServiceHireFormProps) {
  const { publicSettings } = useContentStore();
  const { language, t } = useLanguage();
  const studioContact = getStudioContactInfo(publicSettings);

  const getAttachmentFieldConfig = (slug: string): {
    enabled: boolean;
    label: string;
    helper: string;
    accept: string;
  } => {
    switch (slug) {
      case 'photography':
        return {
          enabled: true,
          label: t.hireForm.attachRefImagesLabel,
          helper: t.hireForm.attachRefImagesHelper,
          accept: '.jpg,.jpeg,.png,.webp,.pdf,.doc,.docx',
        };
      case 'film-documentary':
        return {
          enabled: true,
          label: t.hireForm.attachScriptLabel,
          helper: t.hireForm.attachScriptHelper,
          accept: '.pdf,.doc,.docx,.txt,.ppt,.pptx,.jpg,.jpeg,.png,.webp',
        };
      case 'animation-motion-graphics':
        return {
          enabled: true,
          label: t.hireForm.attachRefFilesLabel,
          helper: t.hireForm.attachRefFilesHelper,
          accept: ALLOWED_EXTS.join(','),
        };
      case 'graphic-design-branding':
        return {
          enabled: true,
          label: t.hireForm.attachBrandLabel,
          helper: t.hireForm.attachBrandHelper,
          accept: ALLOWED_EXTS.join(','),
        };
      case 'digital-media-communication':
        return {
          enabled: false,
          label: '',
          helper: '',
          accept: '',
        };
      default:
        return {
          enabled: true,
          label: t.hireForm.attachDefaultLabel,
          helper: t.hireForm.attachDefaultHelper,
          accept: ALLOWED_EXTS.join(','),
        };
    }
  };

  // Common contact fields
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [hpWebsite, setHpWebsite] = useState('');

  // A. Video Production
  const [videoType, setVideoType] = useState(VIDEO_TYPES[0]);
  const [projectTitle, setProjectTitle] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [intendedAudience, setIntendedAudience] = useState('');
  const [projectLocation, setProjectLocation] = useState('Kigali, Rwanda');
  const [expectedProductionDate, setExpectedProductionDate] = useState('');
  const [additionalRequirements, setAdditionalRequirements] = useState('');

  // B. Photography
  const [photographyType, setPhotographyType] = useState(PHOTOGRAPHY_TYPES[0]);
  const [eventOrProjectName, setEventOrProjectName] = useState('');
  const [expectedPhotographsOrCoverage, setExpectedPhotographsOrCoverage] = useState('');
  const [photographyDate, setPhotographyDate] = useState('');
  const [additionalInstructions, setAdditionalInstructions] = useState('');

  // C. Film & Documentary
  const [productionType, setProductionType] = useState(FILM_PRODUCTION_TYPES[0]);
  const [filmTitle, setFilmTitle] = useState('');
  const [projectConcept, setProjectConcept] = useState('');
  const [expectedDuration, setExpectedDuration] = useState('');
  const [productionLocation, setProductionLocation] = useState('Kigali, Rwanda');
  const [expectedTimeline, setExpectedTimeline] = useState('');
  const [requiredServices, setRequiredServices] = useState<string[]>([
    'Concept & Scripting',
    'Principal Cinematography',
    'Editing & Color Grading',
  ]);

  // D. Animation & Motion Graphics
  const [animationType, setAnimationType] = useState(ANIMATION_TYPES[0]);
  const [ideaDescription, setIdeaDescription] = useState('');
  const [preferredVisualStyle, setPreferredVisualStyle] = useState('');
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState('');

  // E. Graphic Design & Branding
  const [designServiceRequired, setDesignServiceRequired] = useState(DESIGN_SERVICES[0]);
  const [brandInformation, setBrandInformation] = useState('');
  const [requiredDeliverables, setRequiredDeliverables] = useState('');
  const [expectedDeadline, setExpectedDeadline] = useState('');

  // F. Digital Media & Communication
  const [communicationServiceRequired, setCommunicationServiceRequired] = useState(DIGITAL_SERVICES[0]);
  const [organizationWebsite, setOrganizationWebsite] = useState('');
  const [socialMediaLinks, setSocialMediaLinks] = useState('');
  const [projectObjectives, setProjectObjectives] = useState('');
  const [targetAudience, setTargetAudience] = useState('');

  // Attachments & submission state
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<SubmissionSuccess | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const attachmentConfig = getAttachmentFieldConfig(serviceSlug);

  useEffect(() => {
    setErrorMsg(null);
    setSuccessInfo(null);
    if (!attachmentConfig.enabled && files.length > 0) {
      setFiles([]);
    }
  }, [serviceSlug]);

  const toggleFilmModule = (mod: string) => {
    setRequiredServices((prev) =>
      prev.includes(mod) ? prev.filter((item) => item !== mod) : [...prev, mod]
    );
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;

    const combined = [...files, ...selected].slice(0, MAX_FILES);
    for (const file of combined) {
      const ext = `.${(file.name.split('.').pop() || '').toLowerCase()}`;
      if (!ALLOWED_EXTS.includes(ext)) {
        setErrorMsg(
          interpolate(t.hireForm.errUnsupportedFile, {
            name: file.name,
            exts: ALLOWED_EXTS.join(', '),
          })
        );
        e.target.value = '';
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setErrorMsg(interpolate(t.hireForm.errFileTooLarge, { name: file.name }));
        e.target.value = '';
        return;
      }
    }
    setFiles(combined);
    e.target.value = '';
  };

  const buildDetailsPayload = (): { details: Record<string, unknown>; validationError: string | null } => {
    if (fullName.trim().length < 2) {
      return { details: {}, validationError: t.hireForm.errFullName };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return { details: {}, validationError: t.hireForm.errEmail };
    }
    if (phone.replace(/\D/g, '').length < 7) {
      return { details: {}, validationError: t.hireForm.errPhone };
    }

    switch (serviceSlug) {
      case 'video-production':
        if (projectTitle.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errProjectTitle };
        }
        if (projectDescription.trim().length < 10) {
          return { details: {}, validationError: t.hireForm.errProjectDesc };
        }
        if (intendedAudience.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errAudience };
        }
        if (projectLocation.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errLocation };
        }
        if (expectedProductionDate.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errProductionDate };
        }
        return {
          validationError: null,
          details: {
            videoType,
            projectTitle: projectTitle.trim(),
            projectDescription: projectDescription.trim(),
            intendedAudience: intendedAudience.trim(),
            projectLocation: projectLocation.trim(),
            expectedProductionDate: expectedProductionDate.trim(),
            additionalRequirements: additionalRequirements.trim(),
          },
        };

      case 'photography':
        if (eventOrProjectName.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errEventName };
        }
        if (expectedPhotographsOrCoverage.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errPhotoCoverage };
        }
        if (projectLocation.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errLocation };
        }
        if (photographyDate.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errPhotoDate };
        }
        return {
          validationError: null,
          details: {
            photographyType,
            eventOrProjectName: eventOrProjectName.trim(),
            expectedPhotographsOrCoverage: expectedPhotographsOrCoverage.trim(),
            projectLocation: projectLocation.trim(),
            photographyDate: photographyDate.trim(),
            additionalInstructions: additionalInstructions.trim(),
          },
        };

      case 'film-documentary':
        if (filmTitle.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errFilmTitle };
        }
        if (projectConcept.trim().length < 10) {
          return { details: {}, validationError: t.hireForm.errFilmConcept };
        }
        if (expectedDuration.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errDuration };
        }
        if (productionLocation.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errLocation };
        }
        if (expectedTimeline.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errTimeline };
        }
        if (requiredServices.length === 0) {
          return { details: {}, validationError: t.hireForm.errRequiredModules };
        }
        return {
          validationError: null,
          details: {
            productionType,
            filmTitle: filmTitle.trim(),
            projectConcept: projectConcept.trim(),
            expectedDuration: expectedDuration.trim(),
            productionLocation: productionLocation.trim(),
            expectedTimeline: expectedTimeline.trim(),
            requiredServices,
          },
        };

      case 'animation-motion-graphics':
        if (projectTitle.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errAnimationTitle };
        }
        if (ideaDescription.trim().length < 10) {
          return { details: {}, validationError: t.hireForm.errAnimationIdea };
        }
        if (expectedDuration.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errDuration };
        }
        if (preferredVisualStyle.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errVisualStyle };
        }
        if (expectedDeliveryDate.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errDeliveryDate };
        }
        return {
          validationError: null,
          details: {
            animationType,
            projectTitle: projectTitle.trim(),
            ideaDescription: ideaDescription.trim(),
            expectedDuration: expectedDuration.trim(),
            preferredVisualStyle: preferredVisualStyle.trim(),
            expectedDeliveryDate: expectedDeliveryDate.trim(),
          },
        };

      case 'graphic-design-branding':
        if (projectDescription.trim().length < 10) {
          return { details: {}, validationError: t.hireForm.errProjectDesc };
        }
        if (brandInformation.trim().length < 5) {
          return { details: {}, validationError: t.hireForm.errBrandInfo };
        }
        if (requiredDeliverables.trim().length < 3) {
          return { details: {}, validationError: t.hireForm.errDeliverables };
        }
        if (expectedDeadline.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errDeadline };
        }
        return {
          validationError: null,
          details: {
            designServiceRequired,
            projectDescription: projectDescription.trim(),
            brandInformation: brandInformation.trim(),
            requiredDeliverables: requiredDeliverables.trim(),
            expectedDeadline: expectedDeadline.trim(),
          },
        };

      case 'digital-media-communication': {
        const cleanSite = organizationWebsite.trim();
        if (cleanSite && !/^https?:\/\/.+/i.test(cleanSite)) {
          return {
            details: {},
            validationError: t.hireForm.errWebsiteUrl,
          };
        }
        if (projectObjectives.trim().length < 10) {
          return { details: {}, validationError: t.hireForm.errObjectives };
        }
        if (targetAudience.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errTargetAudience };
        }
        if (expectedDuration.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errCampaignDuration };
        }
        return {
          validationError: null,
          details: {
            communicationServiceRequired,
            organizationWebsite: cleanSite,
            socialMediaLinks: socialMediaLinks.trim(),
            projectObjectives: projectObjectives.trim(),
            targetAudience: targetAudience.trim(),
            expectedDuration: expectedDuration.trim(),
            additionalRequirements: additionalRequirements.trim(),
          },
        };
      }

      default:
        if (projectTitle.trim().length < 2) {
          return { details: {}, validationError: t.hireForm.errProjectTitle };
        }
        if (projectDescription.trim().length < 10) {
          return { details: {}, validationError: t.hireForm.errProjectDesc };
        }
        return {
          validationError: null,
          details: {
            projectTitle: projectTitle.trim(),
            projectDescription: projectDescription.trim(),
            expectedDate: expectedProductionDate.trim(),
            location: projectLocation.trim(),
            additionalRequirements: additionalRequirements.trim(),
          },
        };
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    const { details, validationError } = buildDetailsPayload();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    try {
      let res;
      if (attachmentConfig.enabled && files.length > 0) {
        const fd = new FormData();
        fd.append('serviceSlug', serviceSlug);
        fd.append('fullName', fullName.trim());
        if (organization.trim()) fd.append('organization', organization.trim());
        fd.append('email', email.trim());
        fd.append('phone', phone.trim());
        if (estimatedBudget.trim()) fd.append('estimatedBudget', estimatedBudget.trim());
        if (hpWebsite) fd.append('hpWebsite', hpWebsite);
        fd.append('details', JSON.stringify(details));
        for (const f of files) {
          fd.append('attachments', f);
        }
        res = await apiRequest<SubmissionSuccess & { ignored?: boolean }>('/api/service-inquiries', {
          method: 'POST',
          body: fd,
        });
      } else {
        res = await apiRequest<SubmissionSuccess & { ignored?: boolean }>('/api/service-inquiries', {
          method: 'POST',
          body: JSON.stringify({
            serviceSlug,
            fullName: fullName.trim(),
            organization: organization.trim() || undefined,
            email: email.trim(),
            phone: phone.trim(),
            estimatedBudget: estimatedBudget.trim() || undefined,
            hpWebsite: hpWebsite || undefined,
            ...details,
          }),
        });
      }

      if (res.data.ignored) {
        return;
      }

      void trackAnalyticsEvent({
        eventType: 'contact_submit',
        path: `/services/${serviceSlug}`,
      });
      setSuccessInfo(res.data);
      setFiles([]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.hireForm.errSubmitFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const copyReferenceCode = async () => {
    if (!successInfo?.referenceCode) return;
    try {
      await navigator.clipboard.writeText(successInfo.referenceCode);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2500);
    } catch {
      // Clipboard fallback not fatal
    }
  };

  if (successInfo) {
    return (
      <div className="bg-[#FFFFFF] border border-[#B08B45]/45 rounded-sm p-7 sm:p-10 space-y-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="editorial-kicker text-[#8C6A2B]">{t.hireForm.confirmKicker}</p>
            <h3 className="font-display text-3xl font-semibold text-[#171717]">
              {t.hireForm.receivedTitle}
            </h3>
          </div>
        </div>

        <div className="p-5 bg-[#F5F3EF] border border-[#171717]/15 rounded-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#525252]">
              {t.hireForm.refNumberLabel}
            </p>
            <p className="font-mono text-xl font-bold text-[#171717] mt-0.5">
              {successInfo.referenceCode}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void copyReferenceCode()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-xs font-semibold text-[#171717] cursor-pointer self-start sm:self-auto"
          >
            {copiedRef ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedRef ? t.hireForm.copied : t.hireForm.copyRef}</span>
          </button>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm bg-[#F5F3EF]/60 border border-[#171717]/10 rounded-sm p-5">
          <div>
            <dt className="text-[#525252]">{t.hireForm.requestedService}</dt>
            <dd className="font-semibold text-[#171717] mt-0.5">{serviceTitle || successInfo.serviceTitle}</dd>
          </div>
          <div>
            <dt className="text-[#525252]">{t.hireForm.projectLabel}</dt>
            <dd className="font-semibold text-[#171717] mt-0.5">{successInfo.projectTitle}</dd>
          </div>
          <div>
            <dt className="text-[#525252]">{t.hireForm.inquiryStatus}</dt>
            <dd className="font-mono font-semibold text-[#8C6A2B] mt-0.5">{successInfo.status}</dd>
          </div>
          <div>
            <dt className="text-[#525252]">{t.hireForm.submittedLabel}</dt>
            <dd className="text-[#171717] mt-0.5 tabular-nums">
              {formatDateTime(successInfo.createdAt, language)}
            </dd>
          </div>
        </dl>

        <p className="text-sm text-[#292929] leading-relaxed">
          {successInfo.emailDeliveryStatus === 'sent'
            ? t.hireForm.emailSentNote
            : t.hireForm.queuedNote}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setSuccessInfo(null)}
            className="px-4 py-2.5 rounded-sm bg-[#F5F3EF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-xs font-semibold text-[#171717] cursor-pointer"
          >
            {t.hireForm.submitAnother}
          </button>
          <Link
            to="/portfolio"
            className="px-5 py-2.5 rounded-sm bg-[#171717] hover:bg-[#292929] text-xs font-semibold text-[#F5F3EF]"
          >
            {t.hireForm.explorePortfolio}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      noValidate
      className="bg-[#FFFFFF] border border-[#171717]/15 rounded-sm p-6 sm:p-9 space-y-6"
    >
      {/* Header & Service Context */}
      <div className="space-y-3 border-b border-[#171717]/12 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="editorial-kicker text-[#8C6A2B]">{t.hireForm.kicker}</p>
          <span className="px-2.5 py-1 rounded-sm bg-[#F5F3EF] border border-[#B08B45]/40 text-[11px] font-semibold text-[#171717]">
            {t.hireForm.serviceTag}: {serviceTitle}
          </span>
        </div>
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#171717] tracking-tight">
          {interpolate(t.hireForm.requestPrefix, { title: serviceTitle })}
        </h2>
        <p className="text-sm sm:text-base text-[#292929] leading-relaxed max-w-2xl">
          {t.hireForm.intro}
        </p>
        <div className="pt-1">
          <DirectContactLinks
            contact={studioContact}
            tone="light"
            layout="inline"
            showAddress={false}
          />
        </div>
      </div>

      {/* Honeypot */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor={`hp-${serviceSlug}`}>Website</label>
        <input
          id={`hp-${serviceSlug}`}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={hpWebsite}
          onChange={(e) => setHpWebsite(e.target.value)}
        />
      </div>

      {/* Optional Service Switcher (enabled on Start a Project page) */}
      {allowServiceSwitch && servicesList && servicesList.length > 0 && onServiceChange && (
        <div className="p-4 rounded-sm bg-[#F5F3EF] border border-[#171717]/12">
          <label htmlFor="hire-service-switch" className={LABEL_CLS}>
            {t.hireForm.selectedServiceLabel}
          </label>
          <select
            id="hire-service-switch"
            value={serviceSlug}
            onChange={(e) => onServiceChange(e.target.value)}
            className={`${INPUT_CLS} bg-[#FFFFFF]`}
          >
            {servicesList.map((rawS) => {
              const s = getLocalizedService(rawS, language);
              return (
                <option key={s.id} value={s.slug}>
                  {s.title}
                </option>
              );
            })}
            <option value="__integrated__">{t.hireForm.integratedOption}</option>
          </select>
        </div>
      )}

      {/* Client Contact Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="inq-fullname" className={LABEL_CLS}>
            {t.hireForm.fullNameLabel} <span className="text-[#8C6A2B]">*</span>
          </label>
          <input
            id="inq-fullname"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t.hireForm.fullNamePlaceholder}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label htmlFor="inq-org" className={LABEL_CLS}>
            {serviceSlug === 'video-production' ||
            serviceSlug === 'photography' ||
            serviceSlug === 'film-documentary'
              ? t.hireForm.orgCompanyLabel
              : t.hireForm.orgLabel}
          </label>
          <input
            id="inq-org"
            type="text"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            placeholder={t.hireForm.orgPlaceholder}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label htmlFor="inq-email" className={LABEL_CLS}>
            {t.hireForm.emailLabel} <span className="text-[#8C6A2B]">*</span>
          </label>
          <input
            id="inq-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.hireForm.emailPlaceholder}
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label htmlFor="inq-phone" className={LABEL_CLS}>
            {t.hireForm.phoneLabel} <span className="text-[#8C6A2B]">*</span>
          </label>
          <input
            id="inq-phone"
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t.hireForm.phonePlaceholder}
            className={INPUT_CLS}
          />
        </div>
      </div>

      {/* A. VIDEO PRODUCTION */}
      {serviceSlug === 'video-production' && (
        <div className="space-y-4 pt-2 border-t border-[#171717]/10">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="vp-type" className={LABEL_CLS}>
                {t.hireForm.vpTypeLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <select
                id="vp-type"
                value={videoType}
                onChange={(e) => setVideoType(e.target.value)}
                className={INPUT_CLS}
              >
                {VIDEO_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {getOptionLabel(vt, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="vp-title" className={LABEL_CLS}>
                {t.hireForm.vpTitleLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="vp-title"
                type="text"
                required
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder={t.hireForm.vpTitlePlaceholder}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="vp-desc" className={LABEL_CLS}>
              {t.hireForm.vpDescLabel} <span className="text-[#8C6A2B]">*</span>
            </label>
            <textarea
              id="vp-desc"
              rows={4}
              required
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              placeholder={t.hireForm.vpDescPlaceholder}
              className={TEXTAREA_CLS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="vp-audience" className={LABEL_CLS}>
                {t.hireForm.vpAudienceLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="vp-audience"
                type="text"
                required
                value={intendedAudience}
                onChange={(e) => setIntendedAudience(e.target.value)}
                placeholder={t.hireForm.vpAudiencePlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="vp-location" className={LABEL_CLS}>
                {t.hireForm.vpLocationLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="vp-location"
                type="text"
                required
                value={projectLocation}
                onChange={(e) => setProjectLocation(e.target.value)}
                placeholder={t.hireForm.vpLocationPlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="vp-date" className={LABEL_CLS}>
                {t.hireForm.vpDateLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="vp-date"
                type="text"
                required
                value={expectedProductionDate}
                onChange={(e) => setExpectedProductionDate(e.target.value)}
                placeholder={t.hireForm.vpDatePlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="inq-budget" className={LABEL_CLS}>
                {t.hireForm.budgetOptionalLabel}
              </label>
              <input
                id="inq-budget"
                type="text"
                value={estimatedBudget}
                onChange={(e) => setEstimatedBudget(e.target.value)}
                placeholder={t.hireForm.budgetPlaceholder}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="vp-req" className={LABEL_CLS}>
              {t.hireForm.vpReqLabel}
            </label>
            <textarea
              id="vp-req"
              rows={2}
              value={additionalRequirements}
              onChange={(e) => setAdditionalRequirements(e.target.value)}
              placeholder={t.hireForm.vpReqPlaceholder}
              className={TEXTAREA_CLS}
            />
          </div>
        </div>
      )}

      {/* B. PHOTOGRAPHY */}
      {serviceSlug === 'photography' && (
        <div className="space-y-4 pt-2 border-t border-[#171717]/10">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ph-type" className={LABEL_CLS}>
                {t.hireForm.phTypeLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <select
                id="ph-type"
                value={photographyType}
                onChange={(e) => setPhotographyType(e.target.value)}
                className={INPUT_CLS}
              >
                {PHOTOGRAPHY_TYPES.map((pt) => (
                  <option key={pt} value={pt}>
                    {getOptionLabel(pt, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ph-name" className={LABEL_CLS}>
                {t.hireForm.phNameLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="ph-name"
                type="text"
                required
                value={eventOrProjectName}
                onChange={(e) => setEventOrProjectName(e.target.value)}
                placeholder={t.hireForm.phNamePlaceholder}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="ph-coverage" className={LABEL_CLS}>
              {t.hireForm.phCoverageLabel}{' '}
              <span className="text-[#8C6A2B]">*</span>
            </label>
            <textarea
              id="ph-coverage"
              rows={3}
              required
              value={expectedPhotographsOrCoverage}
              onChange={(e) => setExpectedPhotographsOrCoverage(e.target.value)}
              placeholder={t.hireForm.phCoveragePlaceholder}
              className={TEXTAREA_CLS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="ph-location" className={LABEL_CLS}>
                {t.hireForm.vpLocationLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="ph-location"
                type="text"
                required
                value={projectLocation}
                onChange={(e) => setProjectLocation(e.target.value)}
                placeholder={t.hireForm.phLocationPlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="ph-date" className={LABEL_CLS}>
                {t.hireForm.phDateLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="ph-date"
                type="text"
                required
                value={photographyDate}
                onChange={(e) => setPhotographyDate(e.target.value)}
                placeholder={t.hireForm.phDatePlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="inq-budget" className={LABEL_CLS}>
                {t.hireForm.budgetOptionalLabel}
              </label>
              <input
                id="inq-budget"
                type="text"
                value={estimatedBudget}
                onChange={(e) => setEstimatedBudget(e.target.value)}
                placeholder={t.hireForm.budgetShortPlaceholder}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="ph-notes" className={LABEL_CLS}>
              {t.hireForm.phNotesLabel}
            </label>
            <textarea
              id="ph-notes"
              rows={2}
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              placeholder={t.hireForm.phNotesPlaceholder}
              className={TEXTAREA_CLS}
            />
          </div>
        </div>
      )}

      {/* C. FILM AND DOCUMENTARY PRODUCTION */}
      {serviceSlug === 'film-documentary' && (
        <div className="space-y-4 pt-2 border-t border-[#171717]/10">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="fd-type" className={LABEL_CLS}>
                {t.hireForm.fdTypeLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <select
                id="fd-type"
                value={productionType}
                onChange={(e) => setProductionType(e.target.value)}
                className={INPUT_CLS}
              >
                {FILM_PRODUCTION_TYPES.map((ft) => (
                  <option key={ft} value={ft}>
                    {getOptionLabel(ft, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="fd-title" className={LABEL_CLS}>
                {t.hireForm.fdTitleLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="fd-title"
                type="text"
                required
                value={filmTitle}
                onChange={(e) => setFilmTitle(e.target.value)}
                placeholder={t.hireForm.fdTitlePlaceholder}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="fd-concept" className={LABEL_CLS}>
              {t.hireForm.fdConceptLabel} <span className="text-[#8C6A2B]">*</span>
            </label>
            <textarea
              id="fd-concept"
              rows={4}
              required
              value={projectConcept}
              onChange={(e) => setProjectConcept(e.target.value)}
              placeholder={t.hireForm.fdConceptPlaceholder}
              className={TEXTAREA_CLS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="fd-duration" className={LABEL_CLS}>
                {t.hireForm.fdDurationLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="fd-duration"
                type="text"
                required
                value={expectedDuration}
                onChange={(e) => setExpectedDuration(e.target.value)}
                placeholder={t.hireForm.fdDurationPlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="fd-location" className={LABEL_CLS}>
                {t.hireForm.fdLocationLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="fd-location"
                type="text"
                required
                value={productionLocation}
                onChange={(e) => setProductionLocation(e.target.value)}
                placeholder={t.hireForm.fdLocationPlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="fd-timeline" className={LABEL_CLS}>
                {t.hireForm.fdTimelineLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="fd-timeline"
                type="text"
                required
                value={expectedTimeline}
                onChange={(e) => setExpectedTimeline(e.target.value)}
                placeholder={t.hireForm.fdTimelinePlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="inq-budget" className={LABEL_CLS}>
                {t.hireForm.budgetOptionalLabel}
              </label>
              <input
                id="inq-budget"
                type="text"
                value={estimatedBudget}
                onChange={(e) => setEstimatedBudget(e.target.value)}
                placeholder={t.hireForm.budgetShortPlaceholder}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <p className={LABEL_CLS}>
              {t.hireForm.fdRequiredServicesLabel} <span className="text-[#8C6A2B]">*</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FILM_SERVICE_MODULES.map((mod) => {
                const checked = requiredServices.includes(mod);
                return (
                  <label
                    key={mod}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-sm border text-xs font-medium cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#171717] text-[#F5F3EF] border-[#171717]'
                        : 'bg-[#F5F3EF] text-[#292929] border-[#171717]/15 hover:border-[#B08B45]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFilmModule(mod)}
                      className="accent-[#B08B45]"
                    />
                    <span>{getOptionLabel(mod, language)}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* D. ANIMATION AND MOTION GRAPHICS */}
      {serviceSlug === 'animation-motion-graphics' && (
        <div className="space-y-4 pt-2 border-t border-[#171717]/10">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="am-type" className={LABEL_CLS}>
                {t.hireForm.amTypeLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <select
                id="am-type"
                value={animationType}
                onChange={(e) => setAnimationType(e.target.value)}
                className={INPUT_CLS}
              >
                {ANIMATION_TYPES.map((at) => (
                  <option key={at} value={at}>
                    {getOptionLabel(at, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="am-title" className={LABEL_CLS}>
                {t.hireForm.vpTitleLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="am-title"
                type="text"
                required
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder={t.hireForm.amTitlePlaceholder}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="am-idea" className={LABEL_CLS}>
              {t.hireForm.amIdeaLabel} <span className="text-[#8C6A2B]">*</span>
            </label>
            <textarea
              id="am-idea"
              rows={4}
              required
              value={ideaDescription}
              onChange={(e) => setIdeaDescription(e.target.value)}
              placeholder={t.hireForm.amIdeaPlaceholder}
              className={TEXTAREA_CLS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="am-duration" className={LABEL_CLS}>
                {t.hireForm.amDurationLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="am-duration"
                type="text"
                required
                value={expectedDuration}
                onChange={(e) => setExpectedDuration(e.target.value)}
                placeholder={t.hireForm.amDurationPlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="am-style" className={LABEL_CLS}>
                {t.hireForm.amStyleLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="am-style"
                type="text"
                required
                value={preferredVisualStyle}
                onChange={(e) => setPreferredVisualStyle(e.target.value)}
                placeholder={t.hireForm.amStylePlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="am-delivery" className={LABEL_CLS}>
                {t.hireForm.amDeliveryLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="am-delivery"
                type="text"
                required
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                placeholder={t.hireForm.amDeliveryPlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="inq-budget" className={LABEL_CLS}>
                {t.hireForm.budgetOptionalLabel}
              </label>
              <input
                id="inq-budget"
                type="text"
                value={estimatedBudget}
                onChange={(e) => setEstimatedBudget(e.target.value)}
                placeholder={t.hireForm.budgetShortPlaceholder}
                className={INPUT_CLS}
              />
            </div>
          </div>
        </div>
      )}

      {/* E. GRAPHIC DESIGN AND BRANDING */}
      {serviceSlug === 'graphic-design-branding' && (
        <div className="space-y-4 pt-2 border-t border-[#171717]/10">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="gd-service" className={LABEL_CLS}>
                {t.hireForm.gdServiceLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <select
                id="gd-service"
                value={designServiceRequired}
                onChange={(e) => setDesignServiceRequired(e.target.value)}
                className={INPUT_CLS}
              >
                {DESIGN_SERVICES.map((ds) => (
                  <option key={ds} value={ds}>
                    {getOptionLabel(ds, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="gd-deadline" className={LABEL_CLS}>
                {t.hireForm.gdDeadlineLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="gd-deadline"
                type="text"
                required
                value={expectedDeadline}
                onChange={(e) => setExpectedDeadline(e.target.value)}
                placeholder={t.hireForm.gdDeadlinePlaceholder}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="gd-desc" className={LABEL_CLS}>
              {t.hireForm.vpDescLabel} <span className="text-[#8C6A2B]">*</span>
            </label>
            <textarea
              id="gd-desc"
              rows={3}
              required
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              placeholder={t.hireForm.gdDescPlaceholder}
              className={TEXTAREA_CLS}
            />
          </div>

          <div>
            <label htmlFor="gd-brand" className={LABEL_CLS}>
              {t.hireForm.gdBrandLabel} <span className="text-[#8C6A2B]">*</span>
            </label>
            <textarea
              id="gd-brand"
              rows={3}
              required
              value={brandInformation}
              onChange={(e) => setBrandInformation(e.target.value)}
              placeholder={t.hireForm.gdBrandPlaceholder}
              className={TEXTAREA_CLS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="gd-deliverables" className={LABEL_CLS}>
                {t.hireForm.gdDeliverablesLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="gd-deliverables"
                type="text"
                required
                value={requiredDeliverables}
                onChange={(e) => setRequiredDeliverables(e.target.value)}
                placeholder={t.hireForm.gdDeliverablesPlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="inq-budget" className={LABEL_CLS}>
                {t.hireForm.budgetOptionalLabel}
              </label>
              <input
                id="inq-budget"
                type="text"
                value={estimatedBudget}
                onChange={(e) => setEstimatedBudget(e.target.value)}
                placeholder={t.hireForm.budgetShortPlaceholder}
                className={INPUT_CLS}
              />
            </div>
          </div>
        </div>
      )}

      {/* F. DIGITAL MEDIA AND COMMUNICATION */}
      {serviceSlug === 'digital-media-communication' && (
        <div className="space-y-4 pt-2 border-t border-[#171717]/10">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dm-service" className={LABEL_CLS}>
                {t.hireForm.dmServiceLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <select
                id="dm-service"
                value={communicationServiceRequired}
                onChange={(e) => setCommunicationServiceRequired(e.target.value)}
                className={INPUT_CLS}
              >
                {DIGITAL_SERVICES.map((ds) => (
                  <option key={ds} value={ds}>
                    {getOptionLabel(ds, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="dm-website" className={LABEL_CLS}>
                {t.hireForm.dmWebsiteLabel}
              </label>
              <input
                id="dm-website"
                type="url"
                value={organizationWebsite}
                onChange={(e) => setOrganizationWebsite(e.target.value)}
                placeholder={t.hireForm.dmWebsitePlaceholder}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="dm-social" className={LABEL_CLS}>
              {t.hireForm.dmSocialLabel}
            </label>
            <input
              id="dm-social"
              type="text"
              value={socialMediaLinks}
              onChange={(e) => setSocialMediaLinks(e.target.value)}
              placeholder={t.hireForm.dmSocialPlaceholder}
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label htmlFor="dm-objectives" className={LABEL_CLS}>
              {t.hireForm.dmObjectivesLabel} <span className="text-[#8C6A2B]">*</span>
            </label>
            <textarea
              id="dm-objectives"
              rows={4}
              required
              value={projectObjectives}
              onChange={(e) => setProjectObjectives(e.target.value)}
              placeholder={t.hireForm.dmObjectivesPlaceholder}
              className={TEXTAREA_CLS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="dm-audience" className={LABEL_CLS}>
                {t.hireForm.dmAudienceLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="dm-audience"
                type="text"
                required
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder={t.hireForm.dmAudiencePlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="dm-duration" className={LABEL_CLS}>
                {t.hireForm.dmDurationLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="dm-duration"
                type="text"
                required
                value={expectedDuration}
                onChange={(e) => setExpectedDuration(e.target.value)}
                placeholder={t.hireForm.dmDurationPlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="inq-budget" className={LABEL_CLS}>
                {t.hireForm.budgetOptionalLabel}
              </label>
              <input
                id="inq-budget"
                type="text"
                value={estimatedBudget}
                onChange={(e) => setEstimatedBudget(e.target.value)}
                placeholder={t.hireForm.budgetShortPlaceholder}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="dm-req" className={LABEL_CLS}>
              {t.hireForm.vpReqLabel}
            </label>
            <textarea
              id="dm-req"
              rows={2}
              value={additionalRequirements}
              onChange={(e) => setAdditionalRequirements(e.target.value)}
              placeholder={t.hireForm.dmReqPlaceholder}
              className={TEXTAREA_CLS}
            />
          </div>
        </div>
      )}

      {/* Fallback for any custom Admin-created service */}
      {![
        'video-production',
        'photography',
        'film-documentary',
        'animation-motion-graphics',
        'graphic-design-branding',
        'digital-media-communication',
      ].includes(serviceSlug) && (
        <div className="space-y-4 pt-2 border-t border-[#171717]/10">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="gen-title" className={LABEL_CLS}>
                {t.hireForm.vpTitleLabel} <span className="text-[#8C6A2B]">*</span>
              </label>
              <input
                id="gen-title"
                type="text"
                required
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder={t.hireForm.genTitlePlaceholder}
                className={INPUT_CLS}
              />
            </div>
            <div>
              <label htmlFor="inq-budget" className={LABEL_CLS}>
                {t.hireForm.budgetOptionalLabel}
              </label>
              <input
                id="inq-budget"
                type="text"
                value={estimatedBudget}
                onChange={(e) => setEstimatedBudget(e.target.value)}
                placeholder={t.hireForm.budgetShortPlaceholder}
                className={INPUT_CLS}
              />
            </div>
          </div>
          <div>
            <label htmlFor="gen-desc" className={LABEL_CLS}>
              {t.hireForm.vpDescLabel} <span className="text-[#8C6A2B]">*</span>
            </label>
            <textarea
              id="gen-desc"
              rows={4}
              required
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              placeholder={t.hireForm.genDescPlaceholder}
              className={TEXTAREA_CLS}
            />
          </div>
        </div>
      )}

      {/* File Attachments (Services A–E) */}
      {attachmentConfig.enabled && (
        <div className="p-4 sm:p-5 rounded-sm bg-[#F5F3EF] border border-[#171717]/15 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="inq-attachments" className="text-xs font-semibold text-[#171717] flex items-center gap-1.5">
              <Paperclip className="w-3.5 h-3.5 text-[#8C6A2B]" />
              <span>{attachmentConfig.label}</span>
            </label>
            <span className="text-[11px] font-mono text-[#525252]">
              {interpolate(t.hireForm.filesSelectedCount, {
                count: files.length,
                max: MAX_FILES,
              })}
            </span>
          </div>
          <p className="text-xs text-[#525252]">{attachmentConfig.helper}</p>

          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-sm bg-[#FFFFFF] hover:bg-[#ECE8E1] border border-[#171717]/20 text-xs font-semibold text-[#171717] cursor-pointer transition-colors">
            <FileUp className="w-4 h-4 text-[#8C6A2B]" />
            <span>{t.hireForm.attachButton}</span>
            <input
              id="inq-attachments"
              type="file"
              multiple
              accept={attachmentConfig.accept}
              onChange={handleFilesSelected}
              className="sr-only"
            />
          </label>

          {files.length > 0 && (
            <ul className="space-y-1.5 pt-1">
              {files.map((f, idx) => (
                <li
                  key={`${f.name}-${idx}`}
                  className="flex items-center justify-between gap-3 px-3 py-2 rounded-sm bg-[#FFFFFF] border border-[#171717]/10 text-xs"
                >
                  <span className="truncate text-[#171717]">
                    {f.name}{' '}
                    <span className="font-mono text-[#525252]">
                      ({Math.max(1, Math.round(f.size / 1024))} KB)
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={interpolate(t.hireForm.removeFileAria, { name: f.name })}
                    className="p-1 text-[#525252] hover:text-red-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 rounded-sm bg-red-50 border border-red-700/25 text-xs text-red-800"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#171717]/10">
        <p className="text-[11px] text-[#525252]">
          {t.hireForm.referenceNotice}
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 min-h-[46px] px-7 py-3 rounded-sm bg-[#171717] hover:bg-[#292929] disabled:opacity-60 text-xs font-semibold tracking-wider uppercase text-[#F5F3EF] cursor-pointer transition-colors"
        >
          <Send className="w-3.5 h-3.5 text-[#D6B16A]" />
          <span>{submitting ? t.hireForm.submittingBtn : t.hireForm.submitBtn}</span>
        </button>
      </div>
    </form>
  );
}

