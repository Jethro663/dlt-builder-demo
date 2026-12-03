import { BUILDINGS, NPCS } from '../../../townData.js'
import { TOWN_ASSETS } from '../../assets/library.js'
import { createStarterProject } from './createStarterProject.js'

export function createDefaultProject() {
  return createStarterProject({ assets: TOWN_ASSETS, buildings: BUILDINGS, npcs: NPCS })
}
