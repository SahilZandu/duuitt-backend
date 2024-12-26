 const  role_with_permission = [
    {
      id: 1,
      name: 'manager',
      permissions: [
        {
          id: 1,
          active: 1,
          name: 'Menu Management',
        },
        {
          id: 2,
          active: 1,
          name: 'Menu Item in-stock / out of stock',
        },
        {
          id: 3,
          active: 1,
          name: 'Store Online / Offline',
        },
        {
          id: 4,
          active: 1,
          name: 'Manage Team members',
        },
        {
          id: 5,
          active: 1,
          name: 'Payments',
        },
        {
          id: 6,
          active: 1,
          name: 'Orders Management (Accept / Decline)',
        },
        {
          id: 7,
          active: 1,
          name: 'Orders Management (Status update once accepted)',
        },
        {
          id: 8,
          active: 1,
          name: 'Order History',
        },
        {
          id: 9,
          active: 1,
          name: 'Offers',
        },
        {
          id: 10,
          active: 1,
          name: 'Business Profile update',
        },
        {
          id: 11,
          active: 1,
          name: 'Settings (feedback, FSSAI document, bank details, time management etc.)',
        },
        {
          id: 12,
          active: 1,
          name: 'Product Management',
        },
      ],
    },
    {
      id: 2,
      name: 'accounts',
      permissions: [
        {
          id: 5,
          active: 1,
          name: 'Payments',
        },
      ],
    },
    {
      id: 3,
      name: 'cook',
      permissions: [
        {
          id: 6,
          active: 1,
          name: 'Orders Management (Accept / Decline)',
        },
        {
          id: 7,
          active: 1,
          name: 'Orders Management (Status update once accepted)',
        },
        {
          id: 8,
          active: 1,
          name: 'Order History',
        },
      ],
    },
    {
      id: 4,
      name: 'custom',
      permissions: [],
    },
  ];
  
  const permissions = [
    {
      id: 1,
      active: 0,
      name: 'Menu Management',
    },
    {
      id: 2,
      active: 0,
      name: 'Menu Item in-stock / out of stock',
    },
    {
      id: 3,
      active: 0,
      name: 'Store Online / Offline',
    },
    {
      id: 4,
      active: 0,
      name: 'Manage Team members',
    },
    {
      id: 5,
      active: 0,
      name: 'Payments',
    },
    {
      id: 6,
      active: 0,
      name: 'Orders Management (Accept / Decline)',
    },
    {
      id: 7,
      active: 0,
      name: 'Orders Management (Status update once accepted)',
    },
    {
      id: 8,
      active: 0,
      name: 'Order History',
    },
    {
      id: 9,
      active: 0,
      name: 'Offers',
    },
    {
      id: 10,
      active: 0,
      name: 'Business Profile update',
    },
    {
      id: 11,
      active: 0,
      name: 'Settings (feedback, FSSAI document, bank details, time management etc.)',
    },
    {
      id: 12,
      active: 0,
      name: 'Product Management',
    },
  ];
  
  export {role_with_permission, permissions}