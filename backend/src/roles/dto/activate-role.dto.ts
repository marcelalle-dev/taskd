import { IsIn } from 'class-validator';
export class ActivateRoleDto { @IsIn(['delegator', 'collaborator']) role: 'delegator' | 'collaborator'; }
