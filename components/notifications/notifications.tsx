"use client";


//! this is older notifications component that has no order sec
import { useEffect, useState } from "react";

import AnnouncementFeed from "@/components/notifications/AnnouncementFeed";
import CommunityChat from "@/components/notifications/CommunityChat";
import ContactAdminChat from "@/components/notifications/ContactAdminChat";
import AdminSupportInbox from "@/components/notifications/AdminSupportInbox";
import AdminNotes from "@/components/notifications/AdminNotes";
import SectionsScroll, {
  type SectionProps,
} from "@/components/sectionScroll/sectionScroll";
import Reveal from "@/components/ui/Reveal";

type ViewerRole = "loading" | "admin" | "customer" | "guest";

export default function Notifications() {
  const [role, setRole] = useState<ViewerRole>("loading");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function detectRole() {
      try {
        const adminResponse = await fetch("/api/admin/me", {
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        });

        if (!active) return;

        if (adminResponse.ok) {
          setRole("admin");
          return;
        }

        const customerResponse = await fetch("/api/profile/me", {
          cache: "no-store",
          credentials: "same-origin",
          signal: controller.signal,
        });

        if (!active) return;
        setRole(customerResponse.ok ? "customer" : "guest");
      } catch {
        if (active) setRole("guest");
      }
    }

    const timer = window.setTimeout(() => {
      void detectRole();
    }, 0);

    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, []);

  if (role === "loading") {
    return (
      <div className="grid min-h-full place-items-center text-sm text-white/50" dir="rtl">
        در حال بررسی سطح دسترسی...
      </div>
    );
  }

  const isAdmin = role === "admin";

  const sections: SectionProps[] = [
    {
      id: isAdmin ? "support-inbox" : "announcements",
      title: isAdmin ? "پیام‌های کاربران" : "اطلاعیه‌های مدیریت",
      description: (
        <Reveal delay={300}>
          {isAdmin ? <AdminSupportInbox /> : <AnnouncementFeed />}
        </Reveal>
      ),
    },
    {
      id: "community",
      title: "گفت‌وگوی عمومی",
      description: (
        <Reveal delay={300}>
          <CommunityChat />
        </Reveal>
      ),
    },
    {
      id: isAdmin ? "admin-notes" : "contact-admin",
      title: isAdmin ? "یادداشت‌های مدیریت" : "ارتباط با مدیریت",
      description: (
        <Reveal delay={300}>
          {isAdmin ? <AdminNotes /> : <ContactAdminChat />}
        </Reveal>
      ),
    },
  ];

  return <SectionsScroll sectionData={sections} />;
}
