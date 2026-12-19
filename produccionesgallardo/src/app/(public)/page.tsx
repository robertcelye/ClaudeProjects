import { connection } from "next/server";
import { homeController } from "@/controllers/public/home.controller";
import { HomeView } from "@/views/public/home/HomeView";

export default async function HomePage() {
  await connection();
  return <HomeView {...await homeController.index()} />;
}
