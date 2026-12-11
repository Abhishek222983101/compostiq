import { LandingHero } from "@/components/landing/LandingHero";
import { PipelineHero } from "@/components/landing/PipelineHero";
import { Frame } from "@/components/landing/Frame";
import { Reveal } from "@/components/landing/Reveal";
import { Faq, FinalCta, JudgePath, OneRule, PlugIn, SectionHead, UsedMarquee, Walls, WhyNow } from "@/components/landing/LandingSections";

export default function Home() {
  return (
    <>
      <PipelineHero />
      <UsedMarquee />
      <LandingHero />
      <Frame id="walls" inner="sec-pad !py-0"><div className="sec-pad"><Reveal>
        <SectionHead eyebrow="Three load-bearing walls" title="Remove any one and the proof stops holding." sub="The unit, the engine and the passport each answer a different doubt." />
        <div className="mt-12"><Walls /></div>
      </Reveal></div></Frame>
      <Frame id="judge" tone="muted" inner="!py-0"><div className="sec-pad"><Reveal>
        <SectionHead eyebrow="Try it in 3 minutes" title="Eight stops, one batch." />
        <div className="mt-12"><JudgePath /></div>
      </Reveal></div></Frame>
      <Frame id="why" inner="!py-0"><div className="sec-pad"><Reveal><WhyNow /></Reveal></div></Frame>
      <Frame id="rule" tone="muted" inner="!py-0"><div className="sec-pad"><Reveal><OneRule /></Reveal></div></Frame>
      <Frame id="plug" inner="!py-0"><div className="sec-pad"><Reveal><PlugIn /></Reveal></div></Frame>
      <Frame id="faq" tone="muted" inner="!py-0"><div className="sec-pad"><Reveal>
        <SectionHead eyebrow="Questions" title="Straight answers." />
        <div className="mt-10 max-w-[900px]"><Faq /></div>
      </Reveal></div></Frame>
      <Frame inner="!py-0"><div className="sec-pad"><Reveal><FinalCta /></Reveal></div></Frame>
    </>
  );
}
