'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { CheckCircle, XCircle, ExternalLink, Copy, Loader2, KeyRound } from 'lucide-react';
import { toast } from '@/store/uiStore';

interface IntegrationInfo {
  id: string;
  name: string;
  configured: boolean;
  vars: string[];
}

const GUIDES: Record<string, { description: string; steps: string[]; docsUrl: string; required: boolean }> = {
  'google-maps': {
    description: 'Powers address autocomplete during signup and restaurant location pins on maps.',
    docsUrl: 'https://console.cloud.google.com/google/maps-apis/credentials',
    required: false,
    steps: [
      'Go to Google Cloud Console and create (or select) a project',
      'Enable the Maps JavaScript API and Places API',
      'Create an API key under Credentials',
      'Restrict the key to your domain (HTTP referrers) for security',
      'Paste it into NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in .env.local',
    ],
  },
  'google-signin': {
    description: 'Lets customers sign up or log in with their Google account instead of a phone number.',
    docsUrl: 'https://console.cloud.google.com/apis/credentials',
    required: false,
    steps: [
      'In Google Cloud Console, go to APIs and Services, then Credentials',
      'Create an OAuth 2.0 Client ID (type: Web application)',
      'Add your domain to Authorized JavaScript origins, e.g. https://foodrest.co.za',
      'Add your callback URL to Authorized redirect URIs: https://foodrest.co.za/api/auth/callback/google',
      'Copy the Client ID into both GOOGLE_CLIENT_ID and NEXT_PUBLIC_GOOGLE_CLIENT_ID',
      'Copy the Client Secret into GOOGLE_CLIENT_SECRET (server-only, never expose this one)',
    ],
  },
  whatsapp: {
    description: 'Sends the phone verification code via WhatsApp during signup.',
    docsUrl: 'https://developers.facebook.com/docs/whatsapp/cloud-api/get-started',
    required: false,
    steps: [
      'Create a Meta Business Account and a WhatsApp Business app at developers.facebook.com',
      'Get your Phone Number ID from the WhatsApp API Setup page',
      'Generate a permanent access token (System User token recommended for production)',
      'Create and get approval for a message template for OTP codes (Meta requires pre-approved templates)',
      'Set WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN, and WHATSAPP_OTP_TEMPLATE_NAME',
    ],
  },
  sms: {
    description: 'Sends the phone verification code via SMS text message during signup.',
    docsUrl: 'https://www.bulksms.com/account/',
    required: false,
    steps: [
      'Create a BulkSMS account at bulksms.com (South African SMS provider)',
      'Top up credits for your account',
      'Find your API username and password under Account Settings, API',
      'Set BULKSMS_USERNAME and BULKSMS_PASSWORD',
    ],
  },
  voice: {
    description: 'Reads the verification code aloud over a phone call, for customers who prefer it.',
    docsUrl: 'https://console.twilio.com/',
    required: false,
    steps: [
      'Create a Twilio account and buy a phone number with Voice capability',
      'Find your Account SID and Auth Token on the Twilio Console dashboard',
      'Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER',
    ],
  },
  email: {
    description: 'Sends order confirmations, password resets, and staff invites by email.',
    docsUrl: 'https://resend.com/api-keys',
    required: false,
    steps: [
      'Create a free account at resend.com',
      'Verify your sending domain (or use their test domain while developing)',
      'Generate an API key',
      'Set RESEND_API_KEY and EMAIL_FROM, e.g. Foodrest <notifications@foodrest.co.za>',
    ],
  },
  payfast: {
    description: 'Processes real card payments for orders and quotations.',
    docsUrl: 'https://www.payfast.co.za/merchant/dashboard',
    required: true,
    steps: [
      'Create a PayFast merchant account',
      'Find your Merchant ID and Merchant Key under Settings, Integration',
      'Set a Passphrase under the same settings page (used to sign requests securely)',
      'Set PAYFAST_MERCHANT_ID, PAYFAST_MERCHANT_KEY, PAYFAST_PASSPHRASE',
      'Set PAYFAST_SANDBOX=false once ready to accept real payments',
    ],
  },
};

export default function IntegrationsSettingsPage() {
  const [integrations, setIntegrations] = useState<IntegrationInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/admin/integrations-status')
      .then((r) => r.json())
      .then((json) => { if (json.success) setIntegrations(json.data); })
      .finally(() => setLoading(false));
  }, []);

  const copyVarName = (name: string) => {
    navigator.clipboard.writeText(name);
    toast.success('Copied: ' + name);
  };

  const configuredCount = integrations.filter((i) => i.configured).length;

  return (
    <DashboardLayout title="Integrations & API Keys" subtitle={configuredCount + ' of ' + integrations.length + ' configured'}>
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
        <KeyRound className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-800">
          <p className="font-semibold mb-1">This is the one place to manage every external API key</p>
          <p className="text-xs text-blue-700">
            All keys are set as environment variables in your <code className="bg-blue-100 px-1 rounded">.env.local</code> file
            (or your hosting provider's environment settings), never in this UI. This page only shows whether
            each one is detected, never the actual value, so it is safe to keep open even on a shared screen.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="card h-20 animate-pulse" />)}</div>
      ) : (
        <div className="space-y-3">
          {integrations.map((integration) => {
            const guide = GUIDES[integration.id];
            const isExpanded = expanded === integration.id;
            return (
              <div key={integration.id} className="card overflow-hidden">
                <button
                  onClick={() => setExpanded(isExpanded ? null : integration.id)}
                  className="w-full flex items-center justify-between gap-3 p-4 text-left"
                >
                  <div className="flex items-center gap-3">
                    {integration.configured ? (
                      <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-stone-300 flex-shrink-0" />
                    )}
                    <div>
                      <p className="font-semibold text-stone-900 text-sm flex items-center gap-2">
                        {integration.name}
                        {guide && guide.required && !integration.configured && (
                          <span className="badge bg-red-50 text-red-700 text-[10px]">Required for payments</span>
                        )}
                      </p>
                      <p className="text-xs text-muted">{guide ? guide.description : ''}</p>
                    </div>
                  </div>
                  <span className={'badge text-[10px] flex-shrink-0 ' + (integration.configured ? 'bg-green-100 text-green-700' : 'bg-stone-100 text-stone-500')}>
                    {integration.configured ? 'Configured' : 'Not Set Up'}
                  </span>
                </button>

                {isExpanded && guide && (
                  <div className="px-4 pb-4 border-t border-border pt-4">
                    <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-2">Setup Steps</p>
                    <ol className="space-y-1.5 mb-4">
                      {guide.steps.map((step, i) => (
                        <li key={i} className="text-sm text-stone-600 flex gap-2">
                          <span className="text-primary font-semibold flex-shrink-0">{i + 1}.</span> {step}
                        </li>
                      ))}
                    </ol>

                    <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-2">Environment Variables</p>
                    <div className="space-y-1.5 mb-4">
                      {integration.vars.map((varName) => (
                        <div key={varName} className="flex items-center justify-between gap-2 bg-stone-50 rounded-lg px-3 py-2">
                          <code className="text-xs font-mono text-stone-700">{varName}</code>
                          <button onClick={() => copyVarName(varName)} className="p-1 text-muted hover:text-primary transition-colors">
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <a href={guide.docsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                      Open Provider Dashboard <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="bg-stone-50 border border-border rounded-2xl p-4 mt-6 text-xs text-muted">
        <p className="font-semibold text-stone-700 mb-1">A note on graceful fallback</p>
        <p>
          Nothing here is required to run Foodrest locally or demo it. Phone verification codes, emails, and
          SMS messages all fall back to being logged to your server console when a provider is not configured,
          so you can test the full flow without spending a cent. PayFast is the one exception worth setting up
          before going live, since real orders need real payment processing.
        </p>
      </div>
    </DashboardLayout>
  );
}
