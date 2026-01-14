"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Mail, Phone, Tag, Building } from "lucide-react";
import Navbar from "@/components/layout/navbar";
import ContactActivitySection from "@/components/contacts/contact-activity-section";

interface Contact {
  id: string;
  entityType: string;
  firstName: string | null;
  lastName: string | null;
  entityName: string | null;
  email: string | null;
  phone: string | null;
  phonePrefix: string | null;
  phoneArea: string | null;
  type: string;
  deal: {
    id: string;
    title: string;
  };
}

interface ContactDetailClientProps {
  contact: Contact;
  fromDealId?: string;
}

export default function ContactDetailClient({
  contact,
  fromDealId,
}: ContactDetailClientProps) {
  const router = useRouter();

  const isCompany = contact.entityType === "COMPANY";
  const fullName = isCompany
    ? contact.entityName || "Unnamed Company"
    : `${contact.firstName || ""} ${contact.lastName || ""}`.trim() || "Unnamed Contact";
  const initials = isCompany
    ? (contact.entityName?.charAt(0) || "C").toUpperCase()
    : `${(contact.firstName?.charAt(0) || "")}${(contact.lastName?.charAt(0) || "")}`.toUpperCase() || "?";

  const handleBackToDeal = () => {
    if (fromDealId) {
      router.push(`/deals/${fromDealId}`);
    } else {
      router.back();
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Top Navbar - Same as Kanban page */}
      <Navbar />

      {/* Main Content */}
      <main className="flex-1 py-6">
        <div className="max-w-4xl mx-auto px-6 space-y-6">
          {/* Back to Deal Button */}
          {fromDealId && (
            <button
              onClick={handleBackToDeal}
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to deal
            </button>
          )}

          {/* Contact Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Header with Avatar */}
            <div className="px-6 py-6 border-b border-slate-100 bg-slate-50/50 flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 text-xl font-semibold border border-indigo-200">
                {initials}
              </div>
              <div>
                <h1 className="text-2xl font-semibold text-slate-900">{fullName}</h1>
                <p className="text-sm text-slate-500 mt-0.5">Contact Information</p>
              </div>
            </div>

            {/* Contact Details */}
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Type */}
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5 text-slate-400">
                    <Tag className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
                      Type
                    </div>
                    <div className="text-sm text-slate-900 font-medium">
                      {contact.type}
                    </div>
                  </div>
                </div>

                {/* Email */}
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5 text-slate-400">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
                      Email
                    </div>
                    <div className="text-sm text-slate-900 font-medium">
                      {contact.email ? (
                        <a
                          href={`mailto:${contact.email}`}
                          className="text-blue-600 hover:underline"
                        >
                          {contact.email}
                        </a>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Phone */}
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5 text-slate-400">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
                      Phone
                    </div>
                    <div className="text-sm text-slate-900 font-medium">
                      {contact.phone ? (
                        <a
                          href={`tel:${contact.phone}`}
                          className="text-blue-600 hover:underline"
                        >
                          {contact.phone}
                        </a>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Associated Deal */}
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5 text-slate-400">
                    <Building className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
                      Associated Deal
                    </div>
                    <div className="text-sm text-slate-900 font-medium">
                      <button
                        onClick={() => router.push(`/deals/${contact.deal.id}`)}
                        className="text-blue-600 hover:underline"
                      >
                        {contact.deal.title}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Activity Section with Notes and Current Deals */}
          <ContactActivitySection contactId={contact.id} />
        </div>
      </main>
    </div>
  );
}
