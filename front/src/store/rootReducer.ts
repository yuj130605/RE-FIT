import { combineReducers } from "@reduxjs/toolkit";
import authReducer from "@/features/auth/authSlice";
import registeringReducer from "@/features/registering/registeringSlice";

const rootReducer = combineReducers({
    auth: authReducer,
    registering: registeringReducer,
});

export default rootReducer;
