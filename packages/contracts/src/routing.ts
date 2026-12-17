/**
 * RabbitMQ topology names and the message catalog.
 * Commands ask one service to do something; events state that something happened (ADR-0004).
 * Payload schemas are added per message with the `add-event-contract` skill.
 */
export const Exchanges = {
  /** topic exchange: facts, any service may subscribe */
  events: 'aos.events',
  /** direct exchange: commands, exactly one owning service consumes */
  commands: 'aos.commands',
  /** direct exchange: routes failed messages into TTL'd retry tier queues (ADR-0006) */
  retry: 'aos.retry',
} as const;

export const Commands = {
  PaymentAuthorize: 'payment.authorize',
  PaymentCapture: 'payment.capture',
  PaymentVoid: 'payment.void',
  PaymentRefund: 'payment.refund',
  RestaurantOrderRequest: 'restaurant.order.request',
  RestaurantOrderCancel: 'restaurant.order.cancel',
  DeliveryRiderAssign: 'delivery.rider.assign',
  DeliveryCancel: 'delivery.cancel',
} as const;

export const Events = {
  OrderPlaced: 'order.placed',
  OrderStatusChanged: 'order.status_changed',
  OrderCancelled: 'order.cancelled',
  OrderDelivered: 'order.delivered',

  PaymentAuthorized: 'payment.authorized',
  PaymentAuthorizationFailed: 'payment.authorization_failed',
  PaymentCaptured: 'payment.captured',
  PaymentVoided: 'payment.voided',
  PaymentRefunded: 'payment.refunded',

  RestaurantOrderAccepted: 'restaurant.order.accepted',
  RestaurantOrderRejected: 'restaurant.order.rejected',
  RestaurantOrderReady: 'restaurant.order.ready',

  DeliveryRiderAssigned: 'delivery.rider.assigned',
  DeliveryRiderUnavailable: 'delivery.rider.unavailable',
  DeliveryPickedUp: 'delivery.picked_up',
  DeliveryDelivered: 'delivery.delivered',
} as const;

export type CommandType = (typeof Commands)[keyof typeof Commands];
export type EventType = (typeof Events)[keyof typeof Events];
export type MessageType = CommandType | EventType;
