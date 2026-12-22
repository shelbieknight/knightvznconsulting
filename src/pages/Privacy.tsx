import { useEffect } from "react";
import Navbar from "@/components/kv/Navbar";
import Footer from "@/components/kv/Footer";

const H2 = ({ children }: { children: string }) => (
  <h2 className="font-display text-[22px] font-bold text-foreground mt-10 mb-3">{children}</h2>
);

const A = ({ href, children }: { href: string; children: string }) => (
  <a href={href} className="text-pop underline" target="_blank" rel="noopener noreferrer">{children}</a>
);

const Privacy = () => {
  useEffect(() => {
    const previous = document.title;
    document.title = "Privacy | KnightVzn";
    window.scrollTo(0, 0);
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div className="bg-background text-foreground">
      <Navbar />
      <main className="max-w-[760px] mx-auto px-5 pt-36 pb-24 text-[16px] leading-[1.8] text-muted-foreground">
        <h1 className="font-display text-[clamp(36px,5vw,56px)] font-bold leading-[1.05] text-foreground mb-4">Privacy</h1>
        <p>Last updated December 21, 2026. This page explains what knightvzn.ai collects and why.</p>

        <H2>What you send</H2>
        <p>When you use the contact form, your name, email address and message are sent to KnightVzn by email through Web3Forms, a form delivery service. They are used to reply to you. If you book a call, Calendly collects the details you enter there under its own privacy policy.</p>

        <H2>How the site is measured</H2>
        <p>Google Analytics counts visits, pages viewed, where visitors came from and actions such as sending the contact form or clicking to book a call.</p>
        <p className="mt-4">Microsoft Clarity shows how people use the site through behavioral metrics, heatmaps and session replay, such as clicks and scrolling. What you type in the contact form is hidden from these recordings. Microsoft may also use the data it collects as described in the <A href="https://privacy.microsoft.com/privacystatement">Microsoft Privacy Statement</A>.</p>
        <p className="mt-4">Google explains how it uses this data in <A href="https://policies.google.com/technologies/partner-sites">How Google uses information from sites that use its services</A>.</p>
        <p className="mt-4">Cloudflare, which hosts the site, also provides visit and performance counts. Fonts load from Google Fonts, so your browser connects to Google when a page opens.</p>

        <H2>Cookies and your choices</H2>
        <p>Google Analytics and Clarity set cookies to recognize a returning browser. If your browser appears to be in Europe, or sends a Global Privacy Control signal, they stay off unless you accept. Elsewhere they are on unless you decline. You can change your mind at any time with the Cookie choices link at the bottom of every page.</p>

        <H2>Questions or requests</H2>
        <p>To ask what information KnightVzn has about you, or to have it corrected or deleted, email <a href="mailto:shelbie@knightvzn.ai" className="text-pop underline">shelbie@knightvzn.ai</a>.</p>
      </main>
      <Footer />
    </div>
  );
};

export default Privacy;
