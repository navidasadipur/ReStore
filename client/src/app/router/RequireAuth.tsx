import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "../store/configureStore";
import { useEffect } from "react";
import { toast } from "react-toastify";

interface Props {
    roles?: string[];
}


export default function RequireAuth({ roles }: Props) {
    const { user } = useAppSelector(state => state.account);
    const location = useLocation();
    const denied = Boolean(user && roles && !roles.some(role => user.roles?.includes(role)));

    useEffect(() => {
        if (denied) toast.error('شما اجازه دسترسی به این بخش را ندارید.', { toastId: 'access-denied' });
    }, [denied]);

    if (!user) {
        return <Navigate replace to='/login' state={{ from: location }} />
    }

    if (denied) {
        return <Navigate replace to='/catalog' />
    }

    return <Outlet />
}
