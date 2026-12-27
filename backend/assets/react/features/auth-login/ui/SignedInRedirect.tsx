import {useEffect} from 'react';
import {Navigate} from 'react-router';
import {forgetReturnTo, returnTo} from '../model/returnTo';

/** Leaves the sign-in pages once there is a session: to where the person was going, or home. */
export function SignedInRedirect() {
  useEffect(() => forgetReturnTo, []);

  return <Navigate to={returnTo()} replace />;
}
