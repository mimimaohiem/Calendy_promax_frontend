import { cookies } from "next/headers";
import LandingPage from "./landing/page";
import { redirect } from "next/navigation";

export default function Home() {
  const token = cookies().get("token");
  if (token) {
    redirect("/dashboard");
  }
  return <LandingPage />;
}
