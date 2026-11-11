import { MiddlewareFunction, redirect } from "react-router";
import { selectCurrentUser } from "../../features/auth";
import { store } from "../../shared/store";
import { routes } from "./routes";

export const authMiddleware: MiddlewareFunction = (_, next) => {
    const user = selectCurrentUser(store.getState());

    if (!user) {
        return redirect(routes.login.$path());
    }

    return next();
};