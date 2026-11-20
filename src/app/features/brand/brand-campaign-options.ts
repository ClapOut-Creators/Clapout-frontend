import { inject, signal, Signal } from '@angular/core';
import { BrandPortalRepository } from '../../core/data/brand-portal-repository';

export interface CampaignOption {
  label: string;
  value: string;
}

/**
 * The brand's campaigns as select options for the registrations and
 * submissions filters. A failed lookup leaves the list empty: the table still
 * works, only the campaign filter has nothing to offer.
 */
export function useBrandCampaignOptions(): Signal<CampaignOption[]> {
  const repository = inject(BrandPortalRepository);
  const options = signal<CampaignOption[]>([]);
  repository
    .campaigns()
    .then((campaigns) =>
      options.set(campaigns.map((campaign) => ({ label: campaign.title, value: campaign.slug }))),
    )
    .catch(() => options.set([]));
  return options.asReadonly();
}
