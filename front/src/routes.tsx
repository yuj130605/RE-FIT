import { createBrowserRouter, Navigate } from "react-router";
import RequireAuth from "@/components/auth/RequireAuth";
import RequireOnboarding from "@/components/auth/RequireOnboarding";
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import ForgotPassword from "@/pages/ForgotPassword";
import CreateAvatar from "@/pages/onboarding/CreateAvatar";
import BodyInfo from "@/pages/onboarding/BodyInfo";
import StylePreference from "@/pages/onboarding/StylePreference";
import Home from "@/pages/Home.tsx";
import MarketplaceListing from "@/pages/MarketplaceListing";
import ClothesDetail from "@/pages/ClothesDetail";
import LookDetail from "@/pages/LookDetail";
import VirtualFitting from "@/pages/VirtualFitting";

import MyPage from "@/pages/MyPage";
import Chat from "@/pages/Chat";
import ChatRoom from "@/pages/ChatRoom";
import Wishlist from "@/pages/Wishlist";
import EditProfile from "@/pages/EditProfile";
import Settings from "@/pages/Settings";
import PurchaseBids from "@/pages/PurchaseBids";
import SalesHistory from "@/pages/SalesHistory";
import Closet from "@/pages/Closet";
import EditClothes from "@/pages/EditClothes";
import AddClothes from "@/pages/AddClothes";
import PrivacyPolicy from "@/pages/PrivacyPolicy";
import TermsOfService from "@/pages/TermsOfService";
import OAuthCallback from "@/pages/OAuthCallback";
import MyPurchaseRequests from "@/pages/MyPurchaseRequests";

export const router = createBrowserRouter([
    {
        index: true,
        element: <Navigate to="/home" replace />,
    },
    {
        path: "/",
        element: <Navigate to="/home" replace />,
    },
    {
        path: "/login",
        element: <Login />,
    },
    {
        path: "/forgot-password",
        element: <ForgotPassword />,
    },
    {
        path: "/signup",
        element: <Signup />,
    },
    {
        path: "/oauth/callback",
        element: <OAuthCallback />,
    },
    {
        path: "/onboarding",
        children: [
            {
                path: "body-info",
                element: <BodyInfo />,
            },
            {
                path: "style-preference",
                element: <StylePreference />,
            },
            {
                path: "create-avatar",
                element: <CreateAvatar />,
            },
        ],
    },
    {
        element: <RequireOnboarding />,
        children: [
            {
                path: "home",
                element: <Home />,
            },
            {
                path: "marketplace",
                element: <MarketplaceListing />,
            },
            {
                path: "product/:id",
                element: <ClothesDetail />,
            },
            {
                path: "look/:id",
                element: <LookDetail />,
            },
            {
                path: "closet/:userId",
                element: <Closet />,
            },
            {
                path: "privacy-policy",
                element: <PrivacyPolicy />,
            },
            {
                path: "terms",
                element: <TermsOfService />,
            },
        ],
    },
    {
        element: <RequireAuth />,
        children: [
            {
                path: "my-closet",
                element: <Closet />,
            },
            {
                path: "closet",
                element: <Closet />,
            },
            {
                path: "virtual-fitting",
                element: <VirtualFitting />,
            },
            {
                path: "my-page",
                element: <MyPage />,
            },
            {
                path: "chat",
                element: <Chat />,
            },
            {
                path: "chat/:roomId",
                element: <ChatRoom />,
            },
            {
                path: "wishlist",
                element: <Wishlist />,
            },
            {
                path: "edit-profile",
                element: <EditProfile />,
            },
            {
                path: "settings",
                element: <Settings />,
            },
            {
                path: "purchase-bids",
                element: <PurchaseBids />,
            },
            {
                path: "sales-history",
                element: <SalesHistory />,
            },
            {
                path: "edit-product/:id",
                element: <EditClothes />,
            },
            {
                path: "add-clothes",
                element: <AddClothes />,
            },
            {
                path: "purchase-requests",
                element: <MyPurchaseRequests />,
            },
        ],
    },
    {
        path: "*",
        element: <Navigate to="/home" replace />,
    },
]);