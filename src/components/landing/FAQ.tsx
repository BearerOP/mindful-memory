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
        <section id="faq" className="scroll-mt-8 bg-background px-4 py-24">
            <div className="max-w-3xl mx-auto">
                <h2 className="text-4xl md:text-5xl font-serif text-foreground text-center mb-14">
                    Curious minds welcome
                </h2>

                <Accordion type="single" collapsible className="w-full space-y-3">
                    {faqs.map((faq, index) => (
                        <AccordionItem
                            key={index}
                            value={`item-${index}`}
                            className="rounded-3xl border border-[#e8dfd5] bg-[#f4ebe1]/50 px-7 transition-colors duration-200 data-[state=open]:bg-white"
                        >
                            <AccordionTrigger className="py-6 text-left font-serif text-xl leading-7 text-foreground hover:no-underline">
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
