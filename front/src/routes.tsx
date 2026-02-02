import { createBrowserRouter, Navigate } from "react-router";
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
import Fitting from "@/pages/Fitting";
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
import OAuthCallback from "@/pages/OAuthCallback";
import ReceivedPurchaseRequests from "@/pages/ReceivedPurchaseRequests";

export const router = createBrowserRouter([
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
        path: "/home",
        element: <Home />,
    },
    {
        path: "/marketplace",
        element: <MarketplaceListing />,
    },
    {
        path: "/product/:id",
        element: <ClothesDetail />,
    },
    {
        path: "/look/:id",
        element: <LookDetail />,
    },
    {
        path: "/my-closet",
        element: <Closet />,
    },
    {
        path: "/closet",
        element: <Closet />,
    },
    {
        path: "/virtual-fitting",
        element: <VirtualFitting />,
    },
    {
        path: "/fitting",
        element: <Fitting />,
    },
    {
        path: "/my-page",
        element: <MyPage />,
    },
    {
        path: "/chat",
        element: <Chat />,
    },
    {
        path: "/chat/:roomId",
        element: <ChatRoom />,
    },
    {
        path: "/wishlist",
        element: <Wishlist />,
    },
    {
        path: "/edit-profile",
        element: <EditProfile />,
    },
    {
        path: "/settings",
        element: <Settings />,
    },
    {
        path: "/purchase-bids",
        element: <PurchaseBids />,
    },
    {
        path: "/sales-history",
        element: <SalesHistory />,
    },
    {
        path: "/edit-product/:id",
        element: <EditClothes />,
    },
    {
        path: "/add-clothes",
        element: <AddClothes />,
    },
    {
        path: "/oauth/callback",
        element: <OAuthCallback />,
    },
    {
        path: "/received-requests",
        element: <ReceivedPurchaseRequests />,
    },
    {
        path: "*",
        element: <Navigate to="/home" replace />,
    },
]);