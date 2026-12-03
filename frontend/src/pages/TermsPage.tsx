import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

export function TermsPage() {
  const { darkMode } = useTheme();
  const cardCls = darkMode
    ? 'border-slate-800 bg-slate-900 text-slate-100'
    : 'border-slate-200 bg-white text-[#111827]';
  const bodyCls = darkMode ? 'text-slate-300' : 'text-[#4B5563]';

  return (
    <div className="mx-auto max-w-3xl space-y-5 py-2">
      <Link
        to="/settings"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-500"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Settings
      </Link>

      <div className={`rounded-2xl border p-6 shadow-sm space-y-5 ${cardCls}`}>
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Terms and Conditions</h1>
          <p className={`mt-1 text-xs ${bodyCls}`}>
            BazaarNova — AI Product Image & Listing Studio
          </p>
        </div>

        <section className="space-y-1.5">
          <h2 className="text-sm font-semibold">1. Image Uploads & Ownership</h2>
          <p className={`text-sm leading-relaxed ${bodyCls}`}>
            You retain full ownership of the product photographs you upload. By uploading an
            image, you confirm that you have the right to use and process that image for your
            e-commerce listings. Original uploaded images are preserved separately and are not
            overwritten.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm font-semibold">2. AI-Generated Images & Visualizations</h2>
          <p className={`text-sm leading-relaxed ${bodyCls}`}>
            Enhanced images and alternate-angle visualizations are generated using AI models
            based on your uploaded reference photograph. Alternate views are AI
            visualizations and may not represent unseen sides with photographic certainty.
            Always review generated images before publishing them to a marketplace.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm font-semibold">3. AI-Estimated Dimensions & Product Details</h2>
          <p className={`text-sm leading-relaxed ${bodyCls}`}>
            Auto-extracted attributes and AI-estimated dimensions are provided solely as
            convenience suggestions. Image-based dimension estimates are approximate and are
            not physically verified measurements. You are responsible for verifying actual
            product dimensions, weights, materials, and specifications prior to listing.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="text-sm font-semibold">4. Generated Product Descriptions & User Responsibility</h2>
          <p className={`text-sm leading-relaxed ${bodyCls}`}>
            Generated titles, descriptions, highlights, and SEO metadata are editable drafts.
            You are responsible for reviewing, editing, and ensuring that all published
            product claims, compliance statements, and marketplace disclosures are accurate.
          </p>
        </section>
      </div>
    </div>
  );
}
