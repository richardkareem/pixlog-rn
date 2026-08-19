import React from 'react';
import { Provider } from 'react-redux';
import { store } from '../redux/store';

export const withReduxProvider = (Component: React.ComponentType<any>) => {
  return (props: any) => (
    <Provider store={store}>
      <Component {...props} />
    </Provider>
  );
};
