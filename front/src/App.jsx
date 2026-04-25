import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { I18nProvider } from './context/I18nContext.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { CatalogToursProvider } from './context/CatalogToursContext.jsx'
import { FavoritesProvider } from './context/FavoritesContext.jsx'
import { TourReviewsProvider } from './context/TourReviewsContext.jsx'
import { BookingChatsProvider } from './context/BookingChatsContext.jsx'
import MainLayout from './layouts/MainLayout.jsx'
import HomePage from './pages/HomePage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import CatalogPage from './pages/CatalogPage.jsx'
import TourDetailPage from './pages/TourDetailPage.jsx'
import OrganizersLandingPage from './pages/OrganizersLandingPage.jsx'
import OrganizerDashboardPage from './pages/OrganizerDashboardPage.jsx'
import OrganizerTourEditorPage from './pages/OrganizerTourEditorPage.jsx'
import OrganizerPublicPage from './pages/OrganizerPublicPage.jsx'
import HelpPage from './pages/HelpPage.jsx'
import ContactsPage from './pages/ContactsPage.jsx'
import LegalPage from './pages/LegalPage.jsx'
import TourMatchPage from './pages/TourMatchPage.jsx'
import FavoritesPage from './pages/FavoritesPage.jsx'
import TravelerChatsPage from './pages/TravelerChatsPage.jsx'
import BookingChatPage from './pages/BookingChatPage.jsx'
import OrganizerMessagesPage from './pages/OrganizerMessagesPage.jsx'
import SafeDealPage from './pages/SafeDealPage.jsx'
import OrganizerPlanPage from './pages/OrganizerPlanPage.jsx'
import OrganizerMapPage from './pages/OrganizerMapPage.jsx'
import { OrganizerOnly, TravelerOnly } from './components/routes/RoleRoutes.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <I18nProvider>
        <AuthProvider>
          <CatalogToursProvider>
            <FavoritesProvider>
              <TourReviewsProvider>
                <BookingChatsProvider>
              <Routes>
                <Route element={<MainLayout />}>
                  <Route index element={<HomePage />} />
                  <Route path="catalog" element={<CatalogPage />} />
                  <Route path="tours/:slug" element={<TourDetailPage />} />
                  <Route path="orgs/:slug" element={<OrganizerPublicPage />} />
                  <Route path="organizers" element={<OrganizersLandingPage />} />
                  <Route
                    path="organizer"
                    element={
                      <OrganizerOnly>
                        <OrganizerDashboardPage />
                      </OrganizerOnly>
                    }
                  />
                  <Route
                    path="organizer/tours/new"
                    element={
                      <OrganizerOnly>
                        <OrganizerTourEditorPage />
                      </OrganizerOnly>
                    }
                  />
                  <Route
                    path="organizer/plan"
                    element={
                      <OrganizerOnly>
                        <OrganizerPlanPage />
                      </OrganizerOnly>
                    }
                  />
                  <Route
                    path="organizer/map"
                    element={
                      <OrganizerOnly>
                        <OrganizerMapPage />
                      </OrganizerOnly>
                    }
                  />
                  <Route
                    path="organizer/messages"
                    element={
                      <OrganizerOnly>
                        <OrganizerMessagesPage />
                      </OrganizerOnly>
                    }
                  />
                  <Route
                    path="organizer/messages/:threadId"
                    element={
                      <OrganizerOnly>
                        <BookingChatPage mode="organizer" />
                      </OrganizerOnly>
                    }
                  />
                  <Route
                    path="match"
                    element={
                      <TravelerOnly>
                        <TourMatchPage />
                      </TravelerOnly>
                    }
                  />
                  <Route
                    path="favorites"
                    element={
                      <TravelerOnly>
                        <FavoritesPage />
                      </TravelerOnly>
                    }
                  />
                  <Route
                    path="chats"
                    element={
                      <TravelerOnly>
                        <TravelerChatsPage />
                      </TravelerOnly>
                    }
                  />
                  <Route
                    path="chats/:threadId"
                    element={
                      <TravelerOnly>
                        <BookingChatPage mode="traveler" />
                      </TravelerOnly>
                    }
                  />
                  <Route path="help" element={<HelpPage />} />
                  <Route path="safe-deal" element={<SafeDealPage />} />
                  <Route path="contacts" element={<ContactsPage />} />
                  <Route path="legal/:docId" element={<LegalPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
                </BookingChatsProvider>
              </TourReviewsProvider>
            </FavoritesProvider>
          </CatalogToursProvider>
        </AuthProvider>
      </I18nProvider>
    </BrowserRouter>
  )
}
