"use client";

import homeGif from "@/app/assets/home.gif";
import {
  PenTool,
  Shield,
  Users,
  Bot,
  Search,
  FileText,
  CheckCircle,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Github,
  Slack,
  Figma,
  Blocks,
  PanelsTopLeft,
  Trello,
  Check,
} from "lucide-react";
import Link from "next/link";
import { Button } from "../../components/ui/button";
import Layout from "../../components/Layout";
import { useRef, useEffect } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import * as Sentry from "@sentry/nextjs";

// ─── Aura Design Tokens ─────────────────────────────────────────────────────
const ACCENT = "#22d3ee";
const ACCENT_GLOW = "rgba(34, 211, 238, 0.45)";
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// ─── Reveal Variants ────────────────────────────────────────────────────────
const reveal: Variants = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.9, ease: EASE, delay: i * 0.12 },
  }),
};

function IntegrationNetwork({ reduceMotion }: { reduceMotion: boolean }) {
  const integrations = [
    {
      name: "Slack",
      icon: <Slack className="h-6 w-6 text-[#36c5f0]" />,
      position: "left-[11%] top-[24%]",
    },
    {
      name: "GitHub",
      icon: <Github className="h-6 w-6 text-white" />,
      position: "left-[41%] top-[3%]",
    },
    {
      name: "Jira",
      icon: <Blocks className="h-6 w-6 text-[#579dff]" />,
      position: "left-[75%] top-[17%]",
    },
    {
      name: "Notion",
      icon: <span className="font-serif text-2xl font-bold text-white">N</span>,
      position: "left-[88%] top-[43%]",
    },
    {
      name: "Figma",
      icon: <Figma className="h-6 w-6 text-[#f24e1e]" />,
      position: "left-[72%] top-[73%]",
    },
    {
      name: "Projects",
      icon: <PanelsTopLeft className="h-6 w-6 text-[#a78bfa]" />,
      position: "left-[12%] top-[68%]",
    },
  ];

  return (
    <div
      aria-label="WorkContext connects tools like Slack, GitHub, Jira, Notion, and Figma"
      className="relative h-[230px] w-full max-w-[410px] sm:h-[260px] md:h-[280px]"
      role="img"
    >
      <div className="absolute inset-[12%] rounded-full bg-cyan-400/[0.08] blur-3xl" />
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full overflow-visible"
        viewBox="0 0 400 270"
        fill="none"
      >
        <defs>
          <linearGradient id="integration-line" x1="30" y1="30" x2="370" y2="250">
            <stop stopColor="#22d3ee" stopOpacity=".12" />
            <stop offset=".5" stopColor="#22d3ee" stopOpacity=".75" />
            <stop offset="1" stopColor="#8b5cf6" stopOpacity=".28" />
          </linearGradient>
          <filter id="integration-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g
          stroke="url(#integration-line)"
          strokeWidth="1.2"
          filter="url(#integration-glow)"
        >
          <path d="M200 135 C150 116 102 73 45 64" />
          <path d="M200 135 C184 93 178 54 164 25" />
          <path d="M200 135 C239 99 270 68 310 50" />
          <path d="M200 135 C265 131 315 128 365 122" />
          <path d="M200 135 C250 171 268 202 300 217" />
          <path d="M200 135 C147 168 106 192 67 205" />
        </g>
        <circle cx="200" cy="135" r="44" fill="#22d3ee" fillOpacity=".08" />
        <circle cx="200" cy="135" r="31" fill="#22d3ee" fillOpacity=".08" />
      </svg>

      {integrations.map((integration, index) => (
        <motion.div
          key={integration.name}
          aria-hidden="true"
          animate={reduceMotion ? undefined : { y: [0, -4, 0] }}
          transition={{
            duration: 3 + (index % 3) * 0.5,
            repeat: Infinity,
            ease: "easeInOut",
            delay: index * 0.12,
          }}
          className={`absolute z-10 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl border border-white/20 bg-[#0a1018]/90 shadow-[0_0_24px_rgba(34,211,238,0.2)] sm:h-11 sm:w-11 ${integration.position}`}
        >
          {integration.icon}
        </motion.div>
      ))}

      <div className="absolute left-1/2 top-1/2 z-20 flex h-12 w-[76px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-xl border border-cyan-200/50 bg-[#07111c]/95 shadow-[0_0_28px_rgba(34,211,238,0.3)]">
        <span className="bg-gradient-to-br from-cyan-300 to-violet-400 bg-clip-text text-sm font-bold text-transparent">
          W
        </span>
        <span className="text-[8px] font-medium tracking-wide text-white">
          WorkContext
        </span>
      </div>
    </div>
  );
}

function ProductPreview() {
  return (
    <div
      aria-hidden="true"
      className="absolute left-1/2 top-[78%] z-10 hidden h-[360px] w-[min(580px,88vw)] -translate-x-1/2 overflow-hidden rounded-[18px] border border-cyan-200/30 bg-[#080d15] shadow-[0_-8px_80px_rgba(34,211,238,0.16),0_0_45px_rgba(124,58,237,0.12)] [transform:translateX(-50%)_perspective(1100px)_rotateX(5deg)] sm:block lg:top-[70%]"
    >
      <div className="flex h-8 items-center justify-between border-b border-white/10 px-3">
        <div className="flex items-center gap-2">
          <span className="bg-gradient-to-br from-cyan-300 to-violet-400 bg-clip-text text-[10px] font-bold text-transparent">
            W
          </span>
          <span className="text-[9px] font-semibold text-white/85">
            WorkContext
          </span>
        </div>
        <span className="text-[9px] font-medium text-white/80">UI Dashboard</span>
        <div className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
        </div>
      </div>
      <div className="grid h-full grid-cols-[112px_minmax(0,1fr)_138px]">
        <aside className="border-r border-white/10 p-2.5">
          <div className="mb-3 flex items-center gap-1.5 rounded-md bg-white/[0.08] px-2 py-1.5 text-[8px] text-white/90">
            <PanelsTopLeft className="h-3 w-3 text-cyan-300" />
            Dashboard
          </div>
          <p className="mb-2 text-[7px] uppercase tracking-wider text-white/35">
            Workspace
          </p>
          <div className="space-y-2 text-[8px] text-white/55">
            <p className="flex items-center gap-1.5">
              <Search className="h-3 w-3" /> Ask anything
            </p>
            <p className="flex items-center gap-1.5">
              <Trello className="h-3 w-3" /> Projects
            </p>
            <p className="flex items-center gap-1.5">
              <FileText className="h-3 w-3" /> Documents
            </p>
          </div>
        </aside>
        <div className="p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[8px] text-cyan-100/70">
            <Sparkles className="h-3 w-3 text-cyan-300" />
            AI prompt
          </div>
          <div className="rounded-lg border border-cyan-200/40 bg-[#0d1620] p-2.5">
            <p className="mb-2 text-[10px] font-medium text-white">
              Where did we stand on the migration?
            </p>
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full border border-emerald-300/25 bg-emerald-300/10 px-2 py-0.5 text-[7px] text-emerald-100/80">
                Slack Thread
              </span>
              <span className="rounded-full border border-indigo-300/25 bg-indigo-300/10 px-2 py-0.5 text-[7px] text-indigo-100/80">
                GitHub PR
              </span>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-[8px] text-white/50">
            <Check className="h-3 w-3 text-cyan-300" />
            Answer grounded in 2 sources
          </div>
        </div>
        <aside className="border-l border-white/10 p-2.5">
          <p className="mb-2 text-[8px] font-medium text-white/70">Answer</p>
          <div className="rounded-lg border border-emerald-200/25 bg-emerald-300/[0.07] p-2">
            <p className="mb-2 text-[8px] leading-relaxed text-white/75">
              The team agreed to move in phases, starting with shared files.
            </p>
            <span className="rounded-full border border-emerald-200/20 px-1.5 py-0.5 text-[7px] text-emerald-100/75">
              Slack Thread
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Hero Section Component
// ═══════════════════════════════════════════════════════════════════════════════
function HeroSection() {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  // Test Sentry metrics on mount
  useEffect(() => {
    Sentry.metrics.count("homepage_view", 1, { attributes: { page: "home" } });
    Sentry.metrics.distribution("hero_section_load", 100, {
      attributes: { component: "HeroSection" },
    });
    console.log("Sentry test metrics sent: homepage_view, hero_section_load");
  }, []);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);

  return (
    <section
      ref={ref}
      className="relative isolate min-h-[760px] overflow-hidden bg-[#05080f] sm:min-h-[calc(100svh-44px)]"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_68%_78%,rgba(0,185,190,0.2),transparent_38%),radial-gradient(ellipse_at_82%_60%,rgba(52,106,210,0.12),transparent_40%),linear-gradient(180deg,#070a11_0%,#05080f_72%,#061117_100%)]" />
      <motion.div
        style={
          reduceMotion ? undefined : { y: contentY, opacity: contentOpacity }
        }
        className="relative z-20 mx-auto grid w-full max-w-[1200px] grid-cols-1 items-start gap-5 px-[clamp(24px,10.7vw,110px)] pt-6 sm:pt-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-4"
      >
        <div className="relative z-20 pt-1">
          <motion.div
            variants={reveal}
            initial="hidden"
            animate="visible"
            custom={0}
            className="mb-2.5 inline-flex items-center rounded-full border border-cyan-200/15 bg-cyan-200/[0.07] px-2.5 py-1 text-[9px] font-medium uppercase tracking-wide text-cyan-100/80"
          >
            MIT open source <span className="mx-1.5 text-cyan-100/35">•</span>
            Self-hostable <span className="mx-1.5 text-cyan-100/35">•</span> BYOK
          </motion.div>

          <motion.h1
            variants={reveal}
            initial="hidden"
            animate="visible"
            custom={1}
            className="mb-2.5 text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.03] tracking-[-0.035em] text-white"
          >
            Your Team’s Memory,
            <br />
            <span className="text-[#22d3ee]">Finally Searchable.</span>
          </motion.h1>

          <motion.p
            variants={reveal}
            initial="hidden"
            animate="visible"
            custom={2}
            className="max-w-[410px] text-[13px] leading-[1.45] text-white/70"
          >
            WorkContext connects Slack, GitHub, Jira, Notion, and Figma into one
            context-aware workspace. Ask questions, search across tool files,
            and get answers backed by source citations.
          </motion.p>

          <motion.div
            variants={reveal}
            initial="hidden"
            animate="visible"
            custom={3}
            className="mt-4 flex flex-wrap items-center gap-2.5"
          >
            <Button
              asChild
              size="sm"
              className="h-8 rounded-md bg-[#22d3ee] px-3.5 text-[12px] font-semibold text-[#041016] shadow-[0_0_28px_rgba(34,211,238,0.32)] transition-all hover:bg-cyan-200"
            >
              <Link href="/signup" className="flex items-center">
                Start for Free
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-8 rounded-md border-white/30 bg-[#080c14]/70 px-3.5 text-[12px] text-white hover:bg-white/10 hover:text-white"
            >
              <a
                href="https://github.com/marowa-labs/workcontext"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center"
              >
                GitHub
                <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" />
              </a>
            </Button>
          </motion.div>

          <motion.div
            variants={reveal}
            initial="hidden"
            animate="visible"
            custom={4}
            className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] text-white/65"
          >
            {["No credit card required", "Self-Hostable", "End-to-End Encrypted"].map(
              (label) => (
                <span key={label} className="inline-flex items-center gap-1">
                  <CheckCircle className="h-3 w-3 text-white/75" />
                  {label}
                </span>
              ),
            )}
          </motion.div>
        </div>

        <motion.div
          initial="hidden"
          animate="visible"
          variants={reveal}
          custom={2}
          className="relative z-10 flex justify-center lg:pt-2"
        >
          <IntegrationNetwork reduceMotion={!!reduceMotion} />
        </motion.div>
      </motion.div>

      <div className="pointer-events-none absolute right-[7%] top-[76%] z-10 hidden text-white/50 sm:block">
        <Sparkles className="h-8 w-8" />
      </div>
      <ProductPreview />
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Preview Section Component
// ═══════════════════════════════════════════════════════════════════════════════
function PreviewSection() {
  return (
    <section className="relative section-padding bg-[#111111] overflow-hidden">
      <div className="container-custom">
        <motion.div
          variants={reveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          custom={0}
          className="text-center mb-16"
        >
          <p className="text-xs md:text-sm uppercase tracking-[0.35em] text-[#22d3ee] mb-4">
            Product Preview
          </p>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-[#f4f4f2] mb-4">
            See WorkContext in Action
          </h2>
          <p className="text-lg md:text-xl text-[rgba(244,244,242,0.55)] max-w-2xl mx-auto">
            Experience the power of a workspace that understands your context.
          </p>
        </motion.div>

        <motion.div
          variants={reveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          custom={1}
          className="relative max-w-6xl mx-auto"
        >
          {/* Accent hairline top edge */}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#22d3ee]/60 to-transparent" />
          <div className="border border-[rgba(255,255,255,0.08)] bg-[#171717] p-2">
            <img
              src={homeGif.src}
              alt="WorkContext in Action"
              className="w-full h-auto object-cover"
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Comparison Section Component
// ═══════════════════════════════════════════════════════════════════════════════
function ComparisonSection() {
  const highlights = [
    {
      icon: PenTool,
      title: "Focus on What Matters",
      description:
        "Stop juggling multiple tools. Everything you need is in one place, so you can focus on what matters most — your ideas, your work, your team.",
    },
    {
      icon: Shield,
      title: "Context You Can Trust",
      description:
        "Every connection is transparent. See exactly why items are related and trace ideas back to their source with confidence.",
    },
    {
      icon: Users,
      title: "Made for Collaboration",
      description:
        "Real-time editing, comments, and version control keep your team aligned and moving fast.",
    },
  ];

  return (
    <section className="relative section-padding bg-[#0b0b0b] overflow-hidden">
      <div className="container-custom">
        <motion.div
          variants={reveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          custom={0}
          className="text-center mb-16"
        >
          <p className="text-xs md:text-sm uppercase tracking-[0.35em] text-[#22d3ee] mb-4">
            Why WorkContext
          </p>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-[#f4f4f2] mb-4">
            Built to Save You Time and Stress
          </h2>
          <p className="text-lg md:text-xl text-[rgba(244,244,242,0.55)] max-w-2xl mx-auto">
            Say goodbye to tool overload. WorkContext brings your docs, tasks,
            and team together in one intelligent workspace.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {highlights.map((highlight, index) => (
            <motion.div
              key={index}
              variants={reveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              custom={index + 1}
              className="group border border-[rgba(255,255,255,0.08)] bg-[#171717] p-8 text-center transition-all duration-300 hover:border-[#22d3ee]/40 hover:bg-[#1a1a1a]"
            >
              <div className="inline-flex items-center justify-center w-14 h-14 border border-[#22d3ee]/30 bg-[#22d3ee]/10 mb-6 group-hover:bg-[#22d3ee]/20 transition-colors duration-300">
                <highlight.icon className="h-7 w-7 text-[#22d3ee]" />
              </div>
              <h3 className="text-xl font-semibold text-[#f4f4f2] mb-4">
                {highlight.title}
              </h3>
              <p className="text-[rgba(244,244,242,0.55)] leading-relaxed">
                {highlight.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Features Grid Component
// ═══════════════════════════════════════════════════════════════════════════════
function FeaturesGrid() {
  const features = [
    {
      icon: Search,
      title: "Smart @-Mentions",
      description:
        "Type @ to instantly connect people, tasks, and docs across your workspace. No more searching through folders.",
      href: "/features",
    },
    {
      icon: Sparkles,
      title: "Action Extraction",
      description:
        "Highlight any text to create tasks, set deadlines, and assign team members automatically. Turn ideas into action.",
      href: "/features",
    },
    {
      icon: FileText,
      title: "Related Items",
      description:
        "See automatically suggested connections between your docs, tasks, and conversations. Discover what you forgot you knew.",
      href: "/features",
    },
    {
      icon: Bot,
      title: "Workspace Memory",
      description:
        "Ask questions across your entire workspace. Get instant answers with sources.",
      href: "/features",
    },
    {
      icon: Shield,
      title: "Source Transparency",
      description:
        "Every AI suggestion shows exactly where it came from. Hover to see the source doc, task, or conversation.",
      href: "/features",
    },
    {
      icon: Users,
      title: "Real-time Collaboration",
      description:
        "Work together seamlessly with live editing, comments, and version history. Your team, always in sync.",
      href: "/solutions/collaboration",
    },
  ];

  return (
    <section className="relative section-padding bg-[#111111] overflow-hidden">
      <div className="container-custom">
        <motion.div
          variants={reveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          custom={0}
          className="text-center mb-16"
        >
          <p className="text-xs md:text-sm uppercase tracking-[0.35em] text-[#22d3ee] mb-4">
            Capabilities
          </p>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-[#f4f4f2] mb-4">
            Everything You Need, Connected
          </h2>
          <p className="text-lg md:text-xl text-[rgba(244,244,242,0.55)] max-w-2xl mx-auto">
            From ideas to execution — docs, tasks, and team collaboration in one
            intelligent workspace.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <motion.div
              key={index}
              variants={reveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              custom={(index % 3) + 1}
              className="group border border-[rgba(255,255,255,0.08)] bg-[#171717] p-8 cursor-pointer transition-all duration-300 hover:border-[#22d3ee]/40 hover:bg-[#1a1a1a]"
              onClick={() => (window.location.href = feature.href)}
            >
              <div className="inline-flex items-center justify-center w-14 h-14 border border-[#22d3ee]/30 bg-[#22d3ee]/10 mb-6 group-hover:bg-[#22d3ee]/20 transition-colors duration-300">
                <feature.icon className="h-7 w-7 text-[#22d3ee]" />
              </div>
              <h3 className="text-xl font-semibold text-[#f4f4f2] mb-3">
                {feature.title}
              </h3>
              <p className="text-[rgba(244,244,242,0.55)] leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Testimonials Section Component
// ═══════════════════════════════════════════════════════════════════════════════
function TestimonialsSection() {
  const testimonials = [
    {
      quote:
        "The smart @-mentions saved me hours every week. I used to dig through folders looking for docs. Now WorkContext just shows me what's relevant, instantly.",
      author: "Sarah Chen",
      role: "Product Manager, Stripe",
      avatar:
        "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&h=100&fit=crop",
    },
    {
      quote:
        "Finally, a workspace that actually understands context. I asked 'What did we decide about pricing?' and got the exact doc from 3 months ago with the decision.",
      author: "Michael Torres",
      role: "Head of Operations, Linear",
      avatar:
        "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop",
    },
    {
      quote:
        "We replaced other tools with WorkContext. The action extraction alone saves our team 10+ hours a week. Game changer.",
      author: "Alex Rivera",
      role: "CEO, LaunchPad Startups",
      avatar:
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
    },
  ];

  return (
    <section className="relative section-padding bg-[#0b0b0b] overflow-hidden">
      <div className="container-custom">
        <motion.div
          variants={reveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          custom={0}
          className="text-center mb-16"
        >
          <p className="text-xs md:text-sm uppercase tracking-[0.35em] text-[#22d3ee] mb-4">
            Testimonials
          </p>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-[#f4f4f2] mb-4">
            Loved by Productive Teams
          </h2>
          <p className="text-lg md:text-xl text-[rgba(244,244,242,0.55)] max-w-2xl mx-auto">
            Join thousands of individuals and teams who&apos;ve replaced tool
            overload with intelligent, context-aware productivity.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={index}
              variants={reveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              custom={(index % 3) + 1}
              className="border border-[rgba(255,255,255,0.08)] bg-[#171717] p-8 transition-all duration-300 hover:border-[#22d3ee]/40 hover:bg-[#1a1a1a]"
            >
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 rounded-full overflow-hidden mr-4 ring-2 ring-[#22d3ee]/40">
                  <img
                    src={testimonial.avatar}
                    alt={testimonial.author}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[#f4f4f2]">
                    {testimonial.author}
                  </h3>
                  <p className="text-[rgba(244,244,242,0.45)] text-sm">
                    {testimonial.role}
                  </p>
                </div>
              </div>
              <p className="text-[rgba(244,244,242,0.65)] italic leading-relaxed">
                &ldquo;{testimonial.quote}&rdquo;
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// CTA Section Component
// ═══════════════════════════════════════════════════════════════════════════════
function CTASection() {
  return (
    <section className="relative section-padding bg-[#111111] overflow-hidden">
      {/* Glow effects */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#22d3ee]/[0.06] blur-3xl" />
        <div className="absolute top-1/4 right-1/4 w-[300px] h-[300px] bg-[#22d3ee]/[0.04] blur-3xl" />
      </div>

      <div className="container-custom relative z-10">
        <motion.div
          variants={reveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          custom={0}
          className="relative border border-[rgba(255,255,255,0.08)] bg-[#171717] p-12 md:p-16 text-center max-w-4xl mx-auto"
        >
          {/* Accent hairline top edge */}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#22d3ee]/60 to-transparent" />

          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-[#f4f4f2] mb-6">
            Ready to Upgrade Your{" "}
            <span className="text-[#22d3ee]">Productivity?</span>
          </h2>
          <p className="text-lg md:text-xl text-[rgba(244,244,242,0.55)] mb-8 leading-relaxed">
            Join thousands of individuals and teams who&apos;ve already
            transformed their workflow. Start free today.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8">
            <Button
              asChild
              size="lg"
              className="rounded-none bg-[#22d3ee] text-[#0b0b0b] hover:bg-[#67e8f9] font-semibold px-8 py-6 text-lg transition-all duration-300"
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = `0 0 40px ${ACCENT_GLOW}`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = "none";
              }}
            >
              <Link href="/signup" className="flex items-center">
                Get Started Free
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-none border-[rgba(255,255,255,0.16)] text-[#f4f4f2] bg-white/[0.03] hover:bg-white/[0.08] px-8 py-6 text-lg transition-all duration-300"
            >
              <a
                href="https://github.com/marowa-labs/workcontext"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center"
              >
                <Github className="mr-2 h-5 w-5" />
                Join Our Community
              </a>
            </Button>
          </div>

          {/* Trust indicators */}
          <div className="flex flex-col sm:flex-row justify-center items-center gap-6 text-sm text-[rgba(244,244,242,0.45)]">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-[#22d3ee]" />
              <span>No credit card required</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-[#22d3ee]" />
              <span>Cancel anytime</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-[#22d3ee]" />
              <span>Available worldwide</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// Main HomePage Component
// ═══════════════════════════════════════════════════════════════════════════════
export default function HomePage() {
  return (
    <Layout>
      <HeroSection />
      <PreviewSection />
      <ComparisonSection />
      <FeaturesGrid />
      <TestimonialsSection />
      <CTASection />
    </Layout>
  );
}
