import { Brain, Twitter, Github } from 'lucide-react';

export function Footer() {
    return (
        <footer className="bg-[#fcfaf8] pt-20 pb-10 px-4 border-t border-border/30">
            <div className="max-w-6xl mx-auto flex justify-between gap-12 mb-16">
                <div className="col-span-1 md:col-span-1">
                    <div className="flex items-center gap-2 mb-4">
                        <div className="w-8 h-8 rounded-lg bg-earth flex items-center justify-center">
                            {/* <Brain className="w-5 h-5 text-white" />
                             */}
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none"><path d="M 28 0 C 83.228 0 128 44.772 128 100 C 128 44.772 172.772 0 228 0 L 256 0 L 256 156 C 256 211.228 211.228 256 156 256 L 100 256 C 44.772 256 0 211.228 0 156 L 0 0 Z" fill="rgb(84, 84, 84)"></path></svg>

                        </div>
                        <span className="font-semibold text-xl text-foreground tracking-tight">Second Brain</span>
                    </div>
                    <p className="text-muted-foreground text-sm leading-relaxed mb-6">
                        A digital space to preserve, search, and organize your ideas.
                    </p>
                    <div className="flex items-center gap-4">
                        <a href="https://x.com/ankit_twt" target='_blank' className="w-8 h-8 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-earth hover:border-earth transition-colors">
                            <Twitter className="w-4 h-4" />
                        </a>
                        <a href="https://github.com/bearerOP" target='_blank' className="w-8 h-8 rounded-full border border-border flex items-center justify-center text-muted-foreground hover:text-earth hover:border-earth transition-colors">
                            <Github className="w-4 h-4" />
                        </a>
                    </div>
                </div>

                <div>
                    <h4 className="font-semibold text-foreground mb-4 text-sm uppercase tracking-wider">Product</h4>
                    <ul className="flex space-x-3">
                        <li><a href="#features" className="text-muted-foreground hover:text-earth text-sm transition-colors scroll-smooth">Features</a></li>
                        <li><a href="#features" className="text-muted-foreground hover:text-earth text-sm transition-colors">Integrations</a></li>
                        <li><a href="#pricing" className="text-muted-foreground hover:text-earth text-sm transition-colors">Pricing</a></li>
                        <li><a href="#faq" className="text-muted-foreground hover:text-earth text-sm transition-colors">FAQs</a></li>
                    </ul>
                </div>



            </div>

            <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between pt-8 border-t border-border/50">
                <p className="text-xs text-muted-foreground mb-4 md:mb-0">
                    © {new Date().getFullYear()} Second Brain. All rights reserved.
                </p>

                {/* Decorative Badge - similar to Figma 'Aesthettic Theme' badge */}
                <div className="flex items-center gap-2 bg-white border border-border/50 px-3 py-1.5 rounded-full shadow-sm">
                    <div className="w-4 h-4 rounded-full bg-green-400 flex items-center justify-center">
                        <span className="text-[10px] text-white font-bold select-none">SB</span>
                    </div>
                    <p className="text-[10px] font-medium text-foreground uppercase tracking-wider">SYSTEM ONLINE</p>
                </div>
            </div>
        </footer>
    );
}
