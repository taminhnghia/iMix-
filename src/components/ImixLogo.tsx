import React from 'react';

export const ImixLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <img
    src="/imix-logo.png"
    alt="Imix Browser"
    draggable={false}
    referrerPolicy="no-referrer"
    className={`${className} rounded-[22%] object-cover select-none shrink-0`}
  />
);

export const IMIX_AVATAR_URL = '/imix-avatar.jpg';
export const IMIX_OG_THUMBNAIL_URL = '/og-thumbnail.jpg';
export const IMIX_DOMAIN = 'imix.asia';
export const IMIX_WEBSITE_URL = 'https://imix.asia';
