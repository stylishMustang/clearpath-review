// The queue is the home page.

import { redirect } from "next/navigation";

// The review queue is the home screen.
export default function Home() {
  redirect("/queue");
}
