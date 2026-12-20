// "use client";

// import { useEffect, useRef, useState } from "react";
// import { useRouter } from "next/navigation";
// import LiquidGlass from "@/components/ui/LiquidGlass";

// interface AdminInfo {
//   phone: string;
// }

// interface Customer {
//   id: string;
//   name: string;
//   phone: string;
//   createdAt: string;
//   phoneVerified: boolean;
//   status: string;
// }

// interface DashboardData {
//   total: number;
//   customers: Customer[];
// }

// export default function AdminDashboard() {
//   const router = useRouter();

//   const [admin, setAdmin] = useState<AdminInfo | null>(null);
//   const [dashboard, setDashboard] = useState<DashboardData | null>(null);
//   const [loading, setIsLoading] = useState(true);
//   const [error, setError] = useState("");
//   const [loggingOut, setLoggingOut] = useState(false);

//   const loadingRef = useRef(false);

//   const [adminNote, setAdminNote] = useState("");
//   const [isSavingNote, setIsSavingNote] = useState(false);
//   const [noteMessage, setNoteMessage] = useState("");

//   const noteDirtyRef = useRef(false);

//   useEffect(() => {
//     let active = true;

//     async function loadDashboard() {

//       if (
//         !active ||
//         loadingRef.current ||
//         document.visibilityState !== "visible"
//       ) {
//         return;
//       }

//       loadingRef.current = true;

//       try {
//         const [adminResponse, customersResponse, noteResponse] =
//           await Promise.all([
//             fetch("/api/admin/me", {
//               cache: "no-store",
//             }),

//             fetch("/api/admin/customers", {
//               cache: "no-store",
//             }),

//             fetch("/api/admin/notes", {
//               cache: "no-store",
//             }),
//           ]);

//         if (adminResponse.status === 401) {
//           router.replace("/profile");
//           router.refresh();
//           return;
//         }

//         if (!adminResponse.ok || !customersResponse.ok || !noteResponse.ok) {
//           throw new Error("دریافت اطلاعات داشبورد ناموفق بود.");
//         }

//         const [adminData, dashboardData, noteData] = await Promise.all([
//           adminResponse.json(),
//           customersResponse.json(),
//           noteResponse.json(),
//         ]);

//         if (!active) return;

//         setAdmin(adminData.admin);
//         setDashboard(dashboardData);

//         if (!noteDirtyRef.current) {
//           setAdminNote(noteData.text);
//         }

//         setError("");
//       } catch (err) {
//         if (!active) return;

//         setError(
//           err instanceof Error ? err.message : "خطا در دریافت اطلاعات داشبورد.",
//         );
//       } finally {
//         loadingRef.current = false;

//         if (active) {
//           setIsLoading(false);
//         }
//       }
//     }

//     void loadDashboard();

//     const interval = window.setInterval(() => {
//       void loadDashboard();
//     }, 15000);

//     const handleVisibilityChange = () => {
//       if (document.visibilityState === "visible") {
//         void loadDashboard();
//       }
//     };

//     document.addEventListener("visibilitychange", handleVisibilityChange);

//     return () => {
//       active = false;

//       window.clearInterval(interval);

//       document.removeEventListener("visibilitychange", handleVisibilityChange);
//     };
//   }, [router]);

//   async function handleLogout() {
//     if (loggingOut) return;

//     setLoggingOut(true);
//     setError("");

//     try {
//       const response = await fetch("/api/admin/logout", {
//         method: "POST",
//         credentials: "same-origin",
//       });

//       const data = await response.json().catch(() => ({}));

//       if (!response.ok) {
//         throw new Error(data.message || "خروج ناموفق بود.");
//       }

//       setAdmin(null);

//       router.replace("/profile");
//       router.refresh();
//     } catch (err) {
//       setError(
//         err instanceof Error ? err.message : "خروج از حساب مدیریت ناموفق بود.",
//       );
//     } finally {
//       setLoggingOut(false);
//     }
//   }

//   if (loading) {
//     return (
//       <LiquidGlass theme="dark" className="px-3">
//         <main
//           dir="rtl"
//           className="grid min-h-full place-items-center text-olive-50 mx-auto"
//         >
//           {/* bg-[#080e19] text-white */}
//           <div className="flex flex-col items-center gap-4">
//             <div
//               className="
//             size-12 animate-spin rounded-full
//             border-8 border-white/10
//             border-t-indigo-600 my-16
//           "
//             />

//             <p className="text-sm text-slate-400">در حال بارگذاری داشبورد...</p>
//           </div>
//         </main>
//       </LiquidGlass>
//     );
//   }

//   if (!admin) {
//     return (
//       <main
//         dir="rtl"
//         className="grid min-h-full place-items-center bg-[#080e19] p-6"
//       >
//         <p className="text-sm text-red-400">
//           {error || "دسترسی مدیریت تأیید نشد."}
//         </p>
//       </main>
//     );
//   }

//   async function handleSaveNote() {
//     if (isSavingNote) return;

//     setIsSavingNote(true);
//     setNoteMessage("");

//     try {
//       const response = await fetch("/api/admin/notes", {
//         method: "PUT",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         credentials: "same-origin",
//         body: JSON.stringify({
//           text: adminNote,
//         }),
//       });

//       const data = await response.json();

//       if (!response.ok) {
//         throw new Error(data.message || "ذخیره متن ناموفق بود.");
//       }

//       noteDirtyRef.current = false;
//       setNoteMessage("متن با موفقیت ذخیره شد.");
//     } catch (error) {
//       setNoteMessage(
//         error instanceof Error ? error.message : "ذخیره متن ناموفق بود.",
//       );
//     } finally {
//       setIsSavingNote(false);
//     }
//   }

//   return (
//     <LiquidGlass theme="dark" className="mx-5">
//       <main dir="rtl" className="min-h-full text-olive-50 p-4 sm:p-8">
//         {/* bg-[#080e19] p-4 text-white */}
//         <div className="mx-auto max-w-6xl space-y-8">
//           {/* Header */}
//           <header
//             className="
//           flex flex-wrap items-center justify-between gap-4
//           rounded-2xl border border-white/10
//           bg-white/3 p-5
//         "
//           >
//             <div>
//               <p className="text-xs text-emerald-400">MANAGEMENT PANEL</p>

//               <h1 className="mt-2 text-xl font-bold">داشبورد مدیریت</h1>

//               <p dir="ltr" className="mt-2 text-xs text-slate-500">
//                 {admin.phone}
//               </p>
//             </div>

//             <button
//               type="button"
//               onClick={handleLogout}
//               disabled={loggingOut}
//               className="
//               rounded-xl border border-red-400/20
//               bg-red-400/10 px-4 py-2.5
//               text-xs font-semibold text-red-400
//               transition hover:bg-red-400/20
//               disabled:opacity-50
//             "
//             >
//               {loggingOut ? "در حال خروج..." : "خروج از مدیریت"}
//             </button>
//           </header>

//           {error && (
//             <div
//               role="alert"
//               className="
//               rounded-xl border border-red-400/20
//               bg-red-400/10 p-4 text-sm text-red-300
//             "
//             >
//               {error}
//             </div>
//           )}

//           {/* Statistics */}
//           <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
//             <div
//               className="
//             rounded-2xl border border-white/10
//             bg-white/3 p-6
//           "
//             >
//               <p className="text-sm text-slate-400">تعداد کل مشتریان</p>

//               <p className="mt-4 text-3xl font-bold text-emerald-400">
//                 {dashboard?.total ?? 0}
//               </p>
//             </div>

//             <div
//               className="
//             rounded-2xl border border-white/10
//             bg-white/3 p-6
//           "
//             >
//               <p className="text-sm text-slate-400">شماره‌های تأییدنشده</p>

//               <p className="mt-4 text-3xl font-bold text-amber-400">
//                 {dashboard?.customers.filter(
//                   (customer) => !customer.phoneVerified,
//                 ).length ?? 0}
//               </p>

//               <p className="mt-2 text-[11px] text-slate-500">
//                 از میان ۵۰ مشتری آخر
//               </p>
//             </div>
//           </section>

//           {/* notes */}

//           <section
//             className="
//     overflow-hidden rounded-2xl
//     border border-white/10
//     bg-white/3
//   "
//           >
//             <div className="border-b border-white/10 p-5">
//               <h2 className="font-bold text-white">یادداشت مدیریت</h2>

//               <p className="mt-2 text-xs text-slate-500">
//                 برای ثبت توضیحات، برنامه‌ها و مطالب موردنیاز مدیریت
//               </p>
//             </div>

//             <div className="space-y-4 p-5">
//               <textarea
//                 value={adminNote}
//                 onChange={(event) => {
//                   noteDirtyRef.current = true;
//                   setAdminNote(event.target.value);
//                   setNoteMessage("");
//                 }}
//                 maxLength={10000}
//                 rows={7}
//                 placeholder="متن موردنظر خود را اینجا بنویسید..."
//                 className="
//         w-full resize-y rounded-xl
//         border border-white/10
//         bg-black/20 p-4
//         text-sm leading-8 text-white
//         outline-none
//         placeholder:text-slate-600
//         transition
//         focus:border-emerald-400/40
//         focus:ring-2 focus:ring-emerald-400/10
//       "
//               />

//               <div className="flex flex-wrap items-center justify-between gap-3">
//                 <span className="text-xs text-slate-500">
//                   {adminNote.length.toLocaleString("fa-IR")} / ۱۰٬۰۰۰
//                 </span>

//                 <button
//                   type="button"
//                   onClick={handleSaveNote}
//                   disabled={isSavingNote}
//                   className="
//           rounded-xl bg-emerald-500
//           px-5 py-3
//           text-xs font-bold text-white
//           transition hover:bg-emerald-400
//           disabled:cursor-not-allowed
//           disabled:opacity-50
//         "
//                 >
//                   {isSavingNote ? "در حال ذخیره..." : "ذخیره متن"}
//                 </button>
//               </div>

//               {noteMessage && (
//                 <p role="status" className="text-xs text-emerald-400">
//                   {noteMessage}
//                 </p>
//               )}
//             </div>
//           </section>

//           {/* Customers */}
//           <section
//             className="
//           overflow-hidden rounded-2xl
//           border border-white/10
//           bg-white/3
//         "
//           >
//             <div
//               className="
//             flex items-center justify-between
//             border-b border-white/10 p-5
//           "
//             >
//               <div>
//                 <h2 className="font-bold">آخرین مشتریان</h2>

//                 <p className="mt-1 text-xs text-slate-500">
//                   حداکثر ۵۰ مورد آخر
//                 </p>
//               </div>
//             </div>

//             <div className="overflow-x-auto">
//               <table className="w-full min-w-150 text-right text-sm">
//                 <thead className="bg-white/3 text-xs text-slate-400">
//                   <tr>
//                     <th className="px-5 py-4 font-medium">نام</th>
//                     <th className="px-5 py-4 font-medium">شماره موبایل</th>
//                     <th className="px-5 py-4 font-medium">وضعیت شماره</th>
//                     <th className="px-5 py-4 font-medium">تاریخ ثبت</th>
//                   </tr>
//                 </thead>

//                 <tbody className="divide-y divide-white/6">
//                   {dashboard?.customers.map((customer) => (
//                     <tr key={customer.id}>
//                       <td className="px-5 py-4 text-slate-200">
//                         {customer.name}
//                       </td>

//                       <td
//                         dir="ltr"
//                         className="px-5 py-4 text-left text-slate-300"
//                       >
//                         {customer.phone}
//                       </td>

//                       <td className="px-5 py-4">
//                         <span
//                           className={`
//                         rounded-full px-3 py-1 text-[11px]
//                         ${
//                           customer.phoneVerified
//                             ? "bg-emerald-400/10 text-emerald-400"
//                             : "bg-amber-400/10 text-amber-400"
//                         }
//                       `}
//                         >
//                           {customer.phoneVerified ? "تأییدشده" : "تأییدنشده"}
//                         </span>
//                       </td>

//                       <td className="px-5 py-4 text-xs text-slate-400">
//                         {new Date(customer.createdAt).toLocaleDateString(
//                           "fa-IR",
//                         )}
//                       </td>
//                     </tr>
//                   ))}

//                   {!dashboard?.customers.length && (
//                     <tr>
//                       <td
//                         colSpan={4}
//                         className="px-5 py-12 text-center text-slate-500"
//                       >
//                         هنوز اطلاعاتی ثبت نشده است.
//                       </td>
//                     </tr>
//                   )}
//                 </tbody>
//               </table>
//             </div>
//           </section>
//         </div>
//       </main>
//     </LiquidGlass>
//   );
// }

import Admin from "@/components/admin/admin";

export default function AdminPage() {
  return <Admin />;
}