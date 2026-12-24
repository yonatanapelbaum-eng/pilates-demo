import Classes from "@/components/Classes";
import Contact from "@/components/Contact";
import DemoCta from "@/components/DemoCta";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import LiveRefresh from "@/components/LiveRefresh";
import Pricing from "@/components/Pricing";
import Reveal from "@/components/Reveal";
import Schedule from "@/components/Schedule";
import Team from "@/components/Team";
import Testimonials from "@/components/Testimonials";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import { getContent } from "@/lib/content";

// The page is rebuilt in the background at most every 10 seconds, so sheet edits show up quickly.
export const revalidate = 10;

export default async function Home() {
  const c = await getContent();
  return (
    <>
      <Header studio={c.studio} />
      <main id="main">
        <Hero hero={c.hero} image={c.images.hero} />
        <Classes images={c.images} />
        <Schedule schedule={c.schedule} whatsapp={c.whatsapp} />
        <Pricing plans={c.plans} whatsapp={c.whatsapp} />
        <Team members={c.members} />
        <Testimonials items={c.testimonials} />
        <Faq items={c.faq} />
        <Contact studio={c.studio} whatsapp={c.whatsapp} trial={c.trial} />
        <DemoCta whatsapp={c.whatsapp} />
      </main>
      <Footer studio={c.studio} whatsapp={c.whatsapp} credits={c.credits} />
      <WhatsAppFloat whatsapp={c.whatsapp} />
      <Reveal />
      <LiveRefresh />
    </>
  );
}
