import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { AuthProvider } from './contexts/AuthContext';
import { ContentStoreProvider } from './contexts/ContentStoreContext';
import { LanguageProvider } from './contexts/LanguageContext';
import { About } from './pages/About';
import { AdminDashboard } from './pages/Admin/AdminDashboard';
import { Analytics } from './pages/Analytics';
import { BehindTheScenes } from './pages/BehindTheScenes';
import { Casting } from './pages/Casting';
import { CastingOpportunities } from './pages/CastingOpportunities';
import { CastingOpportunityDetail } from './pages/CastingOpportunityDetail';
import { Categories } from './pages/Categories';
import { Community } from './pages/Community';
import { CompanyProfile } from './pages/CompanyProfile';
import { Contact } from './pages/Contact';
import { Home } from './pages/Home';
import { NewsArticleDetail } from './pages/NewsArticleDetail';
import { Newsroom } from './pages/Newsroom';
import { NotFound } from './pages/NotFound';
import { Portfolio } from './pages/Portfolio';
import { ProductionDetail } from './pages/ProductionDetail';
import { Search } from './pages/Search';
import { Series } from './pages/Series';
import { ServiceDetail } from './pages/ServiceDetail';
import { Services } from './pages/Services';
import { StartProject } from './pages/StartProject';
import { TalentRegistration } from './pages/TalentRegistration';
import { Videos } from './pages/Videos';
import { Watch } from './pages/Watch';
import { trackAnalyticsEvent } from './services/analyticsService';

function RouteTracker() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    const watchMatch = pathname.match(/^\/watch\/([^/]+)$/);
    if (watchMatch) {
      void trackAnalyticsEvent({
        eventType: 'watch_visit',
        path: pathname,
        videoYoutubeId: watchMatch[1],
      });
    } else if (pathname === '/search') {
      const q = new URLSearchParams(search).get('q') || undefined;
      void trackAnalyticsEvent({
        eventType: 'search_query',
        path: pathname,
        searchQuery: q,
      });
    } else if (pathname === '/categories') {
      const cat = new URLSearchParams(search).get('category') || undefined;
      void trackAnalyticsEvent({
        eventType: 'category_visit',
        path: pathname,
        categorySlug: cat,
      });
    } else {
      void trackAnalyticsEvent({
        eventType: 'page_view',
        path: pathname,
      });
    }
  }, [pathname, search]);
  return null;
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <ContentStoreProvider>
          <BrowserRouter>
            <RouteTracker />
            <Layout>
              <Routes>
                {/* Corporate Website Routes */}
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/company-profile" element={<CompanyProfile />} />
                <Route path="/services" element={<Services />} />
                <Route path="/services/:slug" element={<ServiceDetail />} />
                <Route path="/portfolio" element={<Portfolio />} />
                <Route path="/portfolio/:slug" element={<ProductionDetail />} />
                <Route path="/productions/:slug" element={<ProductionDetail />} />
                <Route path="/newsroom" element={<Newsroom />} />
                <Route path="/newsroom/:slug" element={<NewsArticleDetail />} />
                <Route path="/behind-the-scenes" element={<BehindTheScenes />} />
                <Route path="/casting" element={<Casting />} />
                <Route path="/casting/opportunities" element={<CastingOpportunities />} />
                <Route path="/casting/opportunities/:slug" element={<CastingOpportunityDetail />} />
                <Route path="/casting/register" element={<TalentRegistration />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/start-project" element={<StartProject />} />

                {/* Preserved Broadcast & Platform Routes */}
                <Route path="/videos" element={<Videos />} />
                <Route path="/watch/:videoId" element={<Watch />} />
                <Route path="/categories" element={<Categories />} />
                <Route path="/series" element={<Series />} />
                <Route path="/community" element={<Community />} />
                <Route path="/search" element={<Search />} />
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/admin/analytics" element={<Analytics />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Layout>
          </BrowserRouter>
        </ContentStoreProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
