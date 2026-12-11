"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

import Icon from "../icon/icon";
import LiquidGlass from "../ui/LiquidGlass";

export default function Navbar() {
  const path = usePathname();

  const [isAdmin, setIsAdmin] = useState(false);

  // Check admin session whenever route changes
  useEffect(() => {
    const controller = new AbortController();

    async function checkAdminSession() {
      try {
        const response = await fetch("/api/admin/me", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });

        setIsAdmin(response.ok);
      } catch {
        if (!controller.signal.aborted) {
          setIsAdmin(false);
        }
      }
    }

    void checkAdminSession();

    return () => controller.abort();
  }, [path]);

  // Keep admin route visible while inside admin pages
  const isAdminRoute =
    path === "/admin" || path.startsWith("/admin/");

  const profileHref =
    isAdmin || isAdminRoute ? "/admin" : "/profile";

  const routes = [
    {
      title: "profile",
      icon: "/icons/profile.svg",
      href: profileHref,
    },
    {
      title: "notifications",
      icon: "/icons/notifications.svg",
      href: "/notifications",
    },
    {
      title: "main",
      icon: "/icons/home.svg",
      href: "/",
    },
    {
      title: "catalog",
      icon: "/icons/catalog.svg",
      href: "/catalog",
    },
    {
      title: "about",
      icon: "/icons/support.svg",
      href: "/about",
    },
  ];

  return (
    <nav
      aria-label="منوی اصلی"
      className="fixed bottom-0 left-0 z-40 w-full"
    >
      <LiquidGlass theme="light" className="relative mx-auto w-full max-w-140">
        <ul className="my-3 flex w-full items-center justify-around gap-3">
          {routes.map((item) => {
            const isActive =
              path === item.href ||
              (item.href !== "/" && path.startsWith(`${item.href}/`));

            return (
              <li key={item.title}>
                <Link
                  href={item.href}
                  title={item.title}
                  aria-label={item.title}
                  aria-current={isActive ? "page" : undefined}
                  className="
                    flex items-center justify-center
                    rounded-xl p-2
                  "
                >
                  <Icon
                    src={item.icon}
                    className={`
                      transition-all duration-200
                      hover:scale-125
                      ${
                        isActive
                          ? "scale-110 text-olive-50"
                          : "text-olive-500"
                      }
                    `}
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </LiquidGlass>
    </nav>
  );
}