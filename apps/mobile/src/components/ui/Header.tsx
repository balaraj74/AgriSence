import React from 'react';
import { AppHeader } from '../journal/AppHeader';

interface HeaderProps {
  title: string;
  subtitle?: string;
  showBackButton?: boolean;
  rightElement?: React.ReactNode;
}

export function Header({ title, subtitle, showBackButton = true, rightElement }: HeaderProps) {
  return (
    <AppHeader
      title={title}
      subtitle={subtitle}
      showBack={showBackButton}
      rightAction={rightElement}
      insetTop={false}
    />
  );
}
