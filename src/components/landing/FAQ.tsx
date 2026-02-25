import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
    {
        question: "What is Second Brain?",
        answer: "Second Brain is a digital productivity tool designed to help you capture, organize, and intuitively access your personal knowledge base. It acts as an extension of your own mind, freeing you from trying to remember everything so you can focus on creativity."
    },
    {
        question: "How does the AI tagging work?",
        answer: "Our system automatically analyzes the content you save (articles, videos, notes) and assigns relevant semantic tags. This means you don't have to manually categorize everything, and finding content later is effortless."
    },
    {
        question: "Is my data private?",
        answer: "Yes, absolutely. We use industry-standard encryption for data at rest and in transit. Your knowledge base is exclusively yours, and our AI models do not train on your personal data."
    }
];

export function FAQ() {
    return (
        <section id="faq" className="py-24 bg-background px-4">
            <div className="max-w-3xl mx-auto">
                <h2 className="text-4xl md:text-5xl font-serif text-foreground text-center mb-16">
                    Curious minds welcome
                </h2>

                <Accordion type="single" collapsible className="w-full space-y-4">
                    {faqs.map((faq, index) => (
                        <AccordionItem
                            key={index}
                            value={`item-${index}`}
                            className="border border-border/50 bg-white/50 rounded-2xl px-6 data-[state=open]:bg-white data-[state=open]:shadow-sm transition-all"
                        >
                            <AccordionTrigger className="text-left text-lg font-medium hover:no-underline py-6 text-foreground/90">
                                {faq.question}
                            </AccordionTrigger>
                            <AccordionContent className="text-muted-foreground pb-6 leading-relaxed text-base pt-0">
                                {faq.answer}
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            </div>
        </section>
    );
}
