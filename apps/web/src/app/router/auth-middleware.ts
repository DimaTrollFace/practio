import { MiddlewareFunction, redirect } from "react-router";
import { store } from "../../shared/store";
import { isRtkApiError } from "../../shared/utils/api-helpers";
import { routes } from "./routes";
import { sessionApi } from "../../features/auth/api/session";

export const authMiddleware: MiddlewareFunction = async (_, next) => {
    const request = store.dispatch(sessionApi.endpoints.currentUser.initiate());
    request.unsubscribe();

    const result = await request;

    if (isRtkApiError(result)) {
        return redirect(routes.login.$path());
    }

    if (!result.data) {
        return redirect(routes.login.$path());
    }

    return next();
};