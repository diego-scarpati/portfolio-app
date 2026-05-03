import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/ui/Footer";
import { BackToTop } from "@/components/ui/BackToTop";
import { HeroSection } from "@/components/sections/HeroSection";
import { PlansSection } from "@/components/sections/PlansSection";
import { ExperienceSection } from "@/components/sections/ExperienceSection";
import { ProjectsSection } from "@/components/sections/ProjectsSection";
import { AboutSection } from "@/components/sections/AboutSection";
import { ContactSection } from "@/components/sections/ContactSection";

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="app-scroll-root" className="app-scroll-root">
        <HeroSection />
        <PlansSection />
        <ExperienceSection />
        <ProjectsSection />
        <AboutSection />
        <ContactSection />
        <Footer />
      </main>
      <BackToTop />
    </>
  );
}
