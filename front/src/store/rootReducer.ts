import { combineReducers } from "@reduxjs/toolkit";
import authReducer from "@/features/auth/authSlice";
import fittingReducer from "@/features/fitting/fittingSlice";

const rootReducer = combineReducers({
    auth: authReducer,
    fitting: fittingReducer,
});

export default rootReducer;
