import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import Landing from './Landing';
import Workspace from './App';
import { api } from './api';
export default function Root() {
    const [user, setUser] = useState(null);
    const [checked, setChecked] = useState(false);
    useEffect(() => {
        api.me()
            .then(async result => {
                setUser(result.data);
                try {
                    const installations = await api.installations();
                    if (installations.length === 0)
                        window.location.assign('/api/github/install');
                }
                catch {
                    // Keep the signed-in workspace available if installation status
                    // cannot be checked; the workspace can retry the GitHub sync.
                }
            })
            .catch(() => setUser(null))
            .finally(() => setChecked(true));
    }, []);
    const signIn = () => { window.location.assign('/oauth2/authorization/github'); };
    const signOut = async () => { try {
        await api.logout();
    }
    finally {
        setUser(null);
        window.location.assign('/');
    } };
    if (!checked)
        return _jsx("main", { className: "grid min-h-screen place-items-center bg-base text-white", children: "Loading your workspace\u2026" });
    if (!user)
        return _jsx(Landing, { onStart: signIn, returning: false });
    return _jsx(Workspace, { user: { name: user.name || user.login, avatar: user.avatarUrl || undefined, interests: [] }, onExit: () => window.location.assign(user.profileUrl), onReset: signOut });
}
