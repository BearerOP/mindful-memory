import { Twitter, Github } from 'lucide-react';
import React, { useEffect, useRef, useState } from "react";

export function Footer() {
    const queryRef = useRef<HTMLDivElement>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                setIsVisible(entry.isIntersecting);
            },
            {
                threshold: 0.1,
            }
        );

        const currentRef = queryRef.current;
        if (currentRef) {
            observer.observe(currentRef);
        }

        return () => {
            if (currentRef) {
                observer.unobserve(currentRef);
            }
        };
    }, []);

    return (
        <footer className="relative bg-gradient-to-b from-[#fcfaf8] to-[#f5f0eb] pt-24 pb-0  overflow-hidden border-t border-earth/10">
            <div className="relative font-highlight z-10 max-w-7xl mx-auto flex flex-col px-6 md:flex-row justify-between gap-12 mb-20">
                <div className="max-w-xs text-center md:text-left mx-auto md:mx-0">
                    <div className="flex items-center justify-center md:justify-start gap-3 mb-6">
                        <img src="/logo.svg" className="w-8 h-8" alt="Logo" />
                        <span className="font-semibold text-2xl text-foreground tracking-tight align-bottom">Query
                            : Second Brain AI</span>
                    </div>
                    <p className="text-muted-foreground text-sm leading-relaxed mb-8 font-[600]">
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
                    <ul className="flex flex gap-4 font-[600]">
                        <li><a href="#features" className="text-muted-foreground hover:text-earth text-sm transition-colors">Features</a></li>
                        <li><a href="#pricing" className="text-muted-foreground hover:text-earth text-sm transition-colors">Pricing</a></li>
                        <li><a href="#faq" className="text-muted-foreground hover:text-earth text-sm transition-colors">FAQs</a></li>
                    </ul>
                </div>
            </div>
            {/* Stylized Text Block with Gradient */}
            <div
                ref={queryRef}
                className="w-full overflow-hidden py-24 relative"
                style={{
                    opacity: isVisible ? 1 : 0.3,
                    transition: 'opacity 2s ease-out',
                }}
            >
                <div
                    className="absolute inset-0 bg-gradient-to-b from-transparent to-[#957e5e]/20"
                    style={{
                        opacity: isVisible ? 1 : 0,
                        transition: 'opacity 2s ease-out',
                    }}
                >
                    <div className="h-full relative -bottom-[1.2rem] lg:-bottom-[2rem] flex items-end justify-center">
                        <h2 className="align-bottom text-[120px] sm:text-[180px] md:text-[14vw] font-highlight font-bolder tracking-[0.1em] md:tracking-[0.15em] text-white select-none leading-none">
                            Query
                        </h2>
                    </div>
                </div>
            </div>
        </footer>
    );
}
