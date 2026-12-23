import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function Pricing() {
    return (
        <section id="pricing" className="scroll-mt-8 bg-background px-4 py-24">

            <div className="max-w-4xl mx-auto text-center">
                <h2 className="text-4xl md:text-5xl font-serif text-foreground mb-4">Invest in your mind</h2>
                <p className="text-muted-foreground text-lg mb-14">
                    Choose a plan that fits your knowledge progression.
                </p>

                {/* The same surface as the feature tiles, so the page reads as one set */}
                <div className="relative mx-auto max-w-sm rounded-3xl border border-[#e8dfd5] bg-[#f4ebe1]/50 p-9 text-left">
                    <div className="mb-6 flex items-center justify-between gap-3">
                        <h3 className="font-serif text-[22px] leading-7 text-foreground">Full Experience</h3>
                        <span className="rounded-full bg-earth-dark px-3 py-1 text-[11px] font-semibold uppercase leading-4 tracking-wider text-white">
                            Most Popular
                        </span>
                    </div>

                    <div className="mb-8 flex items-end gap-1 border-b border-[#e8dfd5] pb-8 tabular-nums">
                        <span className="text-3xl font-light text-muted-foreground">$</span>
                        <span className="text-7xl font-serif text-foreground leading-[0.8] tracking-tight">12</span>
                        <span className="text-base text-muted-foreground mb-1">/mo</span>
                    </div>

                    <div className="mb-9 space-y-4">
                        {[
                            "Unlimited resource uploads",
                            "Advanced semantic search",
                            "Automated tagging system",
                            "Cross-device instant sync"
                        ].map((feature, i) => (
                            <div key={i} className="flex items-center gap-3">
                                <Check className="h-4 w-4 flex-shrink-0 text-earth" strokeWidth={2} />
                                <span className="text-foreground/80 font-medium">{feature}</span>
                            </div>
                        ))}
                    </div>

                    {/* Not on sale yet, so it does not behave like something to press */}
                    <Button disabled data-sound="none" className="w-full rounded-full bg-earth/20 py-6 text-base font-medium text-earth-dark disabled:opacity-100">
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
