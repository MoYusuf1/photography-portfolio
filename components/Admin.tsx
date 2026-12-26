"use client";

import { NextStudio } from "next-sanity/studio";
import studio from "@/sanity.config";

// The hash keeps every screen of the admin at /admin, so a host for plain files can serve it.
export const Admin = () => <NextStudio config={studio} history="hash" />;
