import { Webhook, Copy, CheckCircle2, ArrowRight } from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";

export default function Settings() {
  const [copied, setCopied] = useState(false);
  
  // Construct the absolute webhook URL based on current origin
  const webhookUrl = `${window.location.origin}/api/webhook/whatsapp`;

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy", err);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
          Configuration
        </h1>
        <p className="text-muted-foreground mt-1 text-lg">
          Connect your WhatsApp provider to start intercepting messages.
        </p>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl p-8 border border-border/50 premium-shadow"
      >
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-border/40">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <Webhook className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Webhook Setup</h2>
            <p className="text-muted-foreground text-sm">Configure your Twilio or Meta WhatsApp app</p>
          </div>
        </div>

        <div className="space-y-8">
          <div className="space-y-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-secondary text-xs text-muted-foreground">1</span>
              Copy your Webhook URL
            </h3>
            <p className="text-sm text-slate-600 pl-8">
              This is the endpoint your provider needs to send POST requests to whenever a new message arrives.
            </p>
            <div className="ml-8 relative group">
              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-4 font-mono text-sm text-slate-700 overflow-x-auto">
                <span className="truncate mr-4">{webhookUrl}</span>
                <button
                  onClick={copyToClipboard}
                  className="flex-shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-primary hover:border-primary/50 transition-all premium-shadow-hover"
                >
                  {copied ? <CheckCircle2 className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-secondary text-xs text-muted-foreground">2</span>
              Configure Twilio (Example)
            </h3>
            <div className="ml-8 grid sm:grid-cols-3 gap-4">
              <div className="bg-secondary/30 rounded-xl p-4 border border-border/50">
                <p className="text-sm font-medium mb-1">Method</p>
                <code className="text-primary font-bold">HTTP POST</code>
              </div>
              <div className="bg-secondary/30 rounded-xl p-4 border border-border/50 sm:col-span-2">
                <p className="text-sm font-medium mb-1">Webhook URL</p>
                <code className="text-slate-700 break-all">{webhookUrl}</code>
              </div>
            </div>
          </div>

          <div className="ml-8 bg-amber-50 border border-amber-200 rounded-xl p-5 flex gap-3 text-amber-800 text-sm">
            <ArrowRight className="w-5 h-5 flex-shrink-0 mt-0.5 text-amber-600" />
            <div>
              <strong className="font-semibold block mb-1">Important Note</strong>
              Ensure your application is deployed to a public URL (like on Replit) before configuring the webhook in your provider. Localhost URLs will not work.
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
