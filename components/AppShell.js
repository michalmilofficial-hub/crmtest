"use client";

import Sidebar from "./Sidebar";
import { ToastProvider } from "./Toast";
import { CrmProvider } from "./CrmProvider";

export default function AppShell({ user, children }) {
  return (
    <ToastProvider>
      <CrmProvider userId={user.id}>
        <div className="app">
          <Sidebar user={user} />
          <main className="main">{children}</main>
        </div>
      </CrmProvider>
    </ToastProvider>
  );
}
