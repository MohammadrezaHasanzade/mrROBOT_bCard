// import AnnouncementFeed from "@/components/notifications/AnnouncementFeed";
// import CommunityChat from "@/components/notifications/CommunityChat";
// import ContactAdminChat from "@/components/notifications/ContactAdminChat";
// import SectionsScroll, {
//   SectionProps,
// } from "@/components/sectionScroll/sectionScroll";
// import Reveal from "@/components/ui/Reveal";

// const sections: SectionProps[] = [
//   {
//     id: "announcements",
//     title: "اطلاعیه‌های مدیریت",
//     description: (
//       <Reveal delay={1000}>
//         <AnnouncementFeed />
//       </Reveal>
//     ),
//   },
//   {
//     id: "community",
//     title: "گفت‌وگوی عمومی",
//     description: (
//       <Reveal delay={1000}>
//         <CommunityChat />
//       </Reveal>
//     ),
//   },
//   {
//     id: "contact",
//     title: "ارتباط با مدیریت",
//     description: (
//       <Reveal delay={1000}>
//         <ContactAdminChat />
//       </Reveal>
//     ),
//   },
// ];

// export default function Notifications() {
//   return <SectionsScroll sectionData={sections} />;
// }
import Notifications from "@/components/notifications/notifications";

export default function NotificationsPage() {
  return <Notifications />;
}