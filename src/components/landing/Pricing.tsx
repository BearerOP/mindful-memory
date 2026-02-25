import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function Pricing() {
    return (
        <section id="pricing" className="py-24 bg-background px-4 relative overflow-hidden">
            {/* Decorative gradient blur */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-earth/5 rounded-[100%] blur-3xl -z-10 pointer-events-none"></div>

            <div className="max-w-4xl mx-auto text-center">
                <h2 className="text-4xl md:text-5xl font-serif text-foreground mb-4">Invest in your mind</h2>
                <p className="text-muted-foreground text-lg mb-16">
                    Choose a plan that fits your knowledge progression.
                </p>

                <div className="relative max-w-sm mx-auto bg-white rounded-[2.5rem] p-10 shadow-xl border border-border/50">
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-earth-dark text-white px-6 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider shadow-md">
                        Most Popular
                    </div>

                    <h3 className="text-2xl font-serif text-foreground mb-4">Full Experience</h3>

                    <div className="flex items-end justify-center gap-1 mb-8">
                        <span className="text-3xl font-light text-muted-foreground">$</span>
                        <span className="text-7xl font-serif text-foreground leading-[0.8] tracking-tight">12</span>
                        <span className="text-base text-muted-foreground mb-1">/mo</span>
                    </div>

                    <div className="space-y-4 mb-10 text-left">
                        {[
                            "Unlimited resource uploads",
                            "Advanced semantic search",
                            "Automated tagging system",
                            "Cross-device instant sync"
                        ].map((feature, i) => (
                            <div key={i} className="flex items-center gap-3">
                                <div className="w-5 h-5 rounded-full bg-earth/10 flex items-center justify-center flex-shrink-0">
                                    <Check className="w-3 h-3 text-earth" />
                                </div>
                                <span className="text-foreground/80 font-medium">{feature}</span>
                            </div>
                        ))}
                    </div>

                    <Button className="w-full  rounded-full bg-earth/70 hover:bg-earth-dark/70 text-black/70 py-6 text-lg font-medium shadow-glow hover:scale-[1.02] active:scale-95 transition-transform">
                        Coming Soon!
                    </Button>

                    <p className="text-center text-xs text-muted-foreground mt-4">
                        14-day free trial. No credit card required.
                    </p>
                </div>
            </div>
        </section>
    );
}
