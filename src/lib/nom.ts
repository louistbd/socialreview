import type { Role } from './api';

// Un prénom seul désigne trop de monde (Juridique, B6). Un nom complet : au moins deux mots de deux lettres ou plus.
// « Marie L. » ne suffit pas ; « Marie-Ève » reste un prénom.
export const nomComplet = (nom: string) => nom.trim().split(/\s+/).filter((m) => (m.match(/\p{L}/gu) ?? []).length >= 2).length >= 2;

// Ceux qu'on connaît parfois par le nom de leur commerce, en un seul mot.
export const ROLES_COMMERCE: Role[] = ['proprio', 'prestataire'];
