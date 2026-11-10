import React from 'react';

interface Props {
  children: React.ReactNode;
}
export const MetadataProvider: React.FC<Props> = ({ children }) => {
  const metaTitle = 'Web';
  const metaDescription = 'Web';
  const metaKeywords = 'Web';

  return (
    <>
      <title>{metaTitle}</title>
      <meta name="description" content={metaDescription} />
      <meta name="keywords" content={metaKeywords} />
      {children}
    </>
  );
};
