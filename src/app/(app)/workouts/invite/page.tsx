import { redirect } from "next/navigation";

import { INVITE_HREF } from "@/entities/share";

export default function WorkoutsInviteRedirect() {
  redirect(INVITE_HREF);
}
