import type { Metadata } from "next";
import ProfilePage from "@/app/(panel)/app/profile/page";
import { ka } from "@/i18n/ka";

export const metadata: Metadata = { title: ka.profile.title };

/** Same profile form, inside the admin layout so the admin never leaves the admin panel. */
export default ProfilePage;
