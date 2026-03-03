import { Brain, Twitter, Github } from 'lucide-react';

export function Footer() {
    return (
        <footer className="relative bg-gradient-to-b from-[#fcfaf8] to-[#f5f0eb] pt-24 pb-12 px-6 overflow-hidden border-t border-earth/10">
            {/* ─── Background Stylized Text "query" ─── */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-none select-none z-0 overflow-hidden w-full flex justify-center">
                <span className="text-[12rem] md:text-[20rem] font-serif font-bold text-earth/[0.12] tracking-tighter leading-none">
                    query
                </span>
            </div>

            <div className="relative z-10 max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-12 mb-20">
                <div className="max-w-xs text-center md:text-left mx-auto md:mx-0">
                    <div className="flex items-center justify-center md:justify-start gap-3 mb-6">
                        <img src="/logo.svg" className="w-8 h-8" alt="Logo" />
                        <span className="font-semibold text-2xl text-foreground tracking-tight">Second Brain</span>
                    </div>
                    <p className="text-muted-foreground text-sm leading-relaxed mb-8 font-light">
                        A digital space to preserve, search, and organize your ideas. Built for the modern thinker.
                    </p>
                    <div className="flex items-center justify-center md:justify-start gap-5">
                        <a
                            href="https://x.com/ankit_twt"
                            target='_blank'
                            rel="noreferrer"
                            className="w-10 h-10 rounded-full border border-earth/20 flex items-center justify-center text-earth/60 hover:text-earth hover:border-earth hover:bg-white transition-all shadow-sm"
                        >
                            <Twitter className="w-5 h-5" />
                        </a>
                        <a
                            href="https://github.com/bearerop"
                            target='_blank'
                            rel="noreferrer"
                            className="w-10 h-10 rounded-full border border-earth/20 flex items-center justify-center text-earth/60 hover:text-earth hover:border-earth hover:bg-white transition-all shadow-sm"
                        >
                            <Github className="w-5 h-5" />
                        </a>
                    </div>
                </div>

                <div className="flex flex-col items-center md:items-end text-center md:text-right">
                    <h4 className="font-semibold text-foreground mb-6 text-sm uppercase tracking-widest text-earth">Product</h4>
                    <ul className="flex flex-col gap-4">
                        <li><a href="#features" className="text-muted-foreground hover:text-earth text-sm transition-colors">Features</a></li>
                        <li><a href="#pricing" className="text-muted-foreground hover:text-earth text-sm transition-colors">Pricing</a></li>
                        <li><a href="#faq" className="text-muted-foreground hover:text-earth text-sm transition-colors">FAQs</a></li>
                    </ul>
                </div>
            </div>

            <div className="relative z-10 max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between pt-10 border-t border-earth/10">
                <p className="text-[11px] text-earth/40 uppercase tracking-[0.2em] font-medium mb-4 md:mb-0">
                    © {new Date().getFullYear()} Second Brain • Crafted with care
                </p>

                <div className="flex items-center gap-6">
                    <span className="text-[11px] text-earth/40 uppercase tracking-[0.2em] font-medium cursor-pointer hover:text-earth transition-colors">Status</span>
                    <span className="text-[11px] text-earth/40 uppercase tracking-[0.2em] font-medium cursor-pointer hover:text-earth transition-colors">Docs</span>
                </div>
            </div>
        </footer>
    );
}
