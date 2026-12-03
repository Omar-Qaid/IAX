/** The account master whose party reference is changed: CustTable or VendTable. */
export type PartyAssociationRole = 'customer' | 'vendor';

/** The account and the DirPartyTable record it is currently associated with. */
export interface PartyAssociation {
  role: PartyAssociationRole;
  accountNum: string;
  partyRecId: number;
  partyNumber: string;
  partyName: string;
  partyNameAlias: string;
}

/** A global address book party offered by the "New party record" lookup. */
export interface PartyLookupRow {
  recId: number;
  partyNumber: string;
  name: string;
  nameAlias: string;
  /** Accounts of the same role in the current company that already use this party. */
  associatedAccounts: string[];
}

export interface ChangePartyAssociationInput {
  newPartyRecId: number;
  /** The party shown when the drawer opened; the server rejects the change if it moved since. */
  expectedCurrentPartyRecId: number | null;
}
