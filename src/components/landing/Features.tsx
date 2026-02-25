import { motion } from 'framer-motion';
import { Sparkles, Search, Focus, Shield, Tag, Video, FileText, Image as ImageIcon, Link2 } from 'lucide-react';

const featureCards = [
    {
        icon: <Sparkles className="w-5 h-5" />,
        title: "AI Auto-Tagger",
        description: "Automatically categorizes your content with intelligent tags. Your files, links, and notes are organized seamlessly the moment you save them.",
        colSpan: "col-span-1 md:col-span-5",
        action: "Learn more →"
    },
    {
        icon: <Search className="w-5 h-5" />,
        title: "Semantic Search",
        description: "Find content in seconds. Natural language search understands the intent behind your query.",
        colSpan: "col-span-1 md:col-span-7",
        action: ""
    },
    {
        icon: <Focus className="w-5 h-5" />,
        title: "Browser Capture",
        description: "Save any webpage, tweet, or article instantly with our browser extensions.",
        colSpan: "col-span-1 md:col-span-6",
        action: ""
    },
    {
        icon: <Shield className="w-5 h-5" />,
        title: "Sync Anywhere",
        description: "Access your knowledge base on any device, seamlessly synced and secure.",
        colSpan: "col-span-1 md:col-span-6",
        action: ""
    }
];

const filters = [
    { icon: <ImageIcon className="w-3.5 h-3.5" />, label: "Images" },
    { icon: <Video className="w-3.5 h-3.5" />, label: "Videos", active: true },
    { icon: <FileText className="w-3.5 h-3.5" />, label: "Articles" },
    { icon: <Tag className="w-3.5 h-3.5" />, label: "Audio" },
    { icon: <Sparkles className="w-3.5 h-3.5" />, label: "Podcasts" },
    { icon: <Link2 className="w-3.5 h-3.5" />, label: "Tweets" }
];

export function Features() {
    return (
        <section id="features" className="py-24 bg-background px-4">
            <div className="max-w-6xl mx-auto">
                <div className="text-center mb-16">
                    <h2 className="text-4xl md:text-5xl font-serif text-foreground mb-4">Organized by Context</h2>
                    <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                        Find everything exactly where you need it.
                    </p>
                </div>

                {/* Filter Pills */}
                <div className="flex flex-wrap items-center justify-center gap-3 mb-16">
                    {filters.map((filter, index) => (
                        <button
                            key={index}
                            className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${filter.active
                                    ? 'bg-earth text-white shadow-md'
                                    : 'bg-white border text-foreground/70 hover:bg-earth/5 hover:text-earth border-border/50 shadow-sm'
                                }`}
                        >
                            {filter.icon}
                            {filter.label}
                        </button>
                    ))}
                </div>

                {/* Feature Grid */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    {featureCards.map((card, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.1, duration: 0.5 }}
                            className={`bg-[#f4ebe1]/50 border border-[#e8dfd5] rounded-3xl p-8 hover:bg-[#f4ebe1]/80 transition-colors group ${card.colSpan}`}
                        >
                            <div className="w-10 h-10 rounded-2xl bg-white border border-[#e8dfd5] shadow-sm flex items-center justify-center text-earth mb-6">
                                {card.icon}
                            </div>
                            <h3 className="text-xl font-semibold text-foreground mb-3">{card.title}</h3>
                            <p className="text-muted-foreground leading-relaxed mb-6">{card.description}</p>

                            {card.action && (
                                <a href="#" className="inline-flex items-center text-sm font-semibold text-earth group-hover:text-earth-dark transition-colors mt-auto">
                                    {card.action}
                                </a>
                            )}
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
