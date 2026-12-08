"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import SvgIcon from "../icon/icon";
import LiquidGlass from "../ui/LiquidGlass";

const routes = [
  { title: "profile", icon: "/icons/profile.svg", href: "/profile" },
  {
    title: "notifications",
    icon: "/icons/notifications.svg",
    href: "/notifications",
  },
  { title: "main", icon: "/icons/home.svg", href: "/" },
  { title: "catalog", icon: "/icons/catalog.svg", href: "/catalog" },
  { title: "about", icon: "/icons/support.svg", href: "/about" },
];

export default function Navbar() {
  const path = usePathname();

  return (
    <nav className="w-full fixed bottom-0 left-0 z-20 mx-auto">
      <LiquidGlass className="relative w-full max-w-140 mx-auto">
        <li className="w-full flex justify-around items-center gap-3 my-3">
          {routes.map((item) => (
            <ol key={item.title}>
              <Link href={item.href} className="text-amber-100">
                <SvgIcon
                  src={item.icon}
                  className={`hover:scale-[140%] transition-all duration-75 ${item.href === path ? "text-olive-50 scale-[130%]" : "text-olive-500"}`}
                />
              </Link>
            </ol>
          ))}
        </li>
      </LiquidGlass>
    </nav>
  );
}
