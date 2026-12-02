"use server";

import { runAction } from "@/lib/action";
import {
  cancelSchema, createItemSchema, deleteMasterSchema, itemIdSchema, masterSchema, productionSchema, updateItemSchema,
} from "./schemas";
import * as service from "./service";

export async function createItemAction(input: unknown) {
  return runAction(createItemSchema, input, (s, d) => service.createItem(s, d.planId, d.values));
}
export async function updateItemAction(input: unknown) {
  return runAction(updateItemSchema, input, (s, d) => service.updateItem(s, d.itemId, d.values));
}
export async function submitItemAction(input: unknown) {
  return runAction(itemIdSchema, input, (s, d) => service.submitItem(s, d.itemId));
}
export async function startProductionAction(input: unknown) {
  return runAction(itemIdSchema, input, (s, d) => service.startProduction(s, d.itemId));
}
export async function cancelItemAction(input: unknown) {
  return runAction(cancelSchema, input, (s, d) => service.cancelItem(s, d.itemId, d.reason));
}
export async function duplicateItemAction(input: unknown) {
  return runAction(itemIdSchema, input, (s, d) => service.duplicateItem(s, d.itemId));
}
export async function setProductionStatusAction(input: unknown) {
  return runAction(productionSchema, input, (s, d) => service.setProductionStatus(s, d.itemId, d.productionStatus));
}
export async function addMasterAction(input: unknown) {
  return runAction(masterSchema, input, (s, d) => service.addMaster(s, d.type, d.name));
}
export async function deleteMasterAction(input: unknown) {
  return runAction(deleteMasterSchema, input, (s, d) => service.deleteMaster(s, d.type, d.id));
}
