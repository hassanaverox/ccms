/**
 * Averox Legal - Court Case Management System
 * Copyright (c) 2024 Averox Ltd. All rights reserved.
 * 
 * Object Storage Module Index
 * 
 * Exports all object storage functionality for document management.
 * 
 * @module object_storage/index
 * @author Averox Ltd Development Team
 */

export {
  ObjectStorageService,
  ObjectNotFoundError,
  objectStorageClient,
} from "./objectStorage";

export type {
  ObjectAclPolicy,
  ObjectAccessGroup,
  ObjectAccessGroupType,
  ObjectAclRule,
} from "./objectAcl";

export {
  canAccessObject,
  getObjectAclPolicy,
  setObjectAclPolicy,
} from "./objectAcl";

export { registerObjectStorageRoutes } from "./routes";

